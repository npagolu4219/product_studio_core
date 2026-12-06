import { Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, Subject, map, distinctUntilChanged } from 'rxjs';
import { AiMessage, Artifact, ContextAttachment, Conversation } from '../models/psc.models';
import { CHAT_ARTIFACT_ID, getArtifactLabel, isChatMode, toArtifactType } from '../constants/artifact-options';
import { buildArtifactContent, composeArtifactContent } from '../constants/artifact-content';
import { ClarifyRequest, clarifyOf, clarifyQuestionsFor, clarifySummary } from '../constants/clarify-questions';
import { ChatMode, INTERVIEW_NEXT_STEPS, InterviewAsk, InterviewQuestion, interviewOf, looksLikeQuestion } from '../constants/project-interview';
import { ProjectBriefService } from './project-brief.service';
import { PscMockDataService } from './psc-mock-data.service';
import { StudioApiService } from './studio/studio-api.service';
import { AGENT_ARTIFACTS, AGENT_KINDS, AgentIndexEntry, agentPhase, getAgent, phaseLabel } from '../constants/agent-catalog';

export interface SendMessageOptions {
  artifactId: string;
  /** Context this message is grounded in, as labels ("Decision — Adopt Stripe …", "Jira — ACP-120 …"). */
  contextNames: string[];
  /** The project's lifecycle position and evaluation plan ("Define phase (exit gate: …) · evaluated on …"). */
  lifecycle?: string;
  /** Golden workflow progress, appended to the reply ("Idea to delivery · step 1 of 4 …"). */
  workflowNote?: string;
  /** Draft straight away, without asking clarifying questions first. */
  skipClarify?: boolean;
  /** Build the draft from this request (the original ask plus clarifying answers) instead of the message text. */
  draftPrompt?: string;
  /** Answer lines to echo in the reply ("Using your answers: …"). */
  answerLines?: string[];
  /** Who the chat is shared with ("Checkout squad", "Abdul Sabir"); the first draft says who can see it. */
  sharedWith?: string[];
  /** Agent from the Agent Catalog to run on this message ("L0-inception-epic-creator"). */
  agentId?: string;
}

const STORAGE_KEY = 'psc.conversations.v1';
const RESPONSE_DELAY_MS = 1800;
const PROGRESS_TICK_MS = 150;

/**
 * Owns prompt conversations and their history. State lives here (not in the
 * Home component) so history survives navigation between routes and a
 * pending AI response still lands in the right conversation if the user
 * switches chats while it is generating.
 */
@Injectable({ providedIn: 'root' })
export class ConversationService {
  private readonly brief = inject(ProjectBriefService);
  private readonly projects = inject(PscMockDataService);
  private readonly studioApi = inject(StudioApiService);
  private readonly conversationsSubject = new BehaviorSubject<Conversation[]>(this.load());
  private readonly pendingSubject = new BehaviorSubject<Set<string>>(new Set());

  /** Signal view of all conversations (unsorted) for signal-based consumers such as the artifact canvas. */
  readonly conversations = toSignal(this.conversationsSubject, { requireSync: true });

  /** Simulated generation progress (0–100) per conversation id while a reply is pending. */
  readonly generationProgress = signal<Record<string, number>>({});
  /** Emits a conversation id each time an assistant reply lands in it. */
  readonly replyArrived = new Subject<string>();

  /** All conversations, most recently updated first. */
  readonly conversations$: Observable<Conversation[]> = this.conversationsSubject.pipe(
    map(list => [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  );

  /** Chats that belong to a project, most recent first. */
  forProject(projectId: string): Conversation[] {
    return this.conversationsSubject.value
      .filter(c => c.projectId === projectId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getConversation(id: string): Conversation | undefined {
    return this.conversationsSubject.value.find(c => c.id === id);
  }

  watchConversation(id: string): Observable<Conversation | undefined> {
    return this.conversationsSubject.pipe(map(list => list.find(c => c.id === id)));
  }

  isPending$(id: string): Observable<boolean> {
    return this.pendingSubject.pipe(map(set => set.has(id)), distinctUntilChanged());
  }

  isPending(id: string): boolean {
    return this.pendingSubject.value.has(id);
  }

  /** Creates a new conversation from the first prompt and starts the AI reply. */
  startConversation(prompt: string, options: SendMessageOptions & { contextIds: string[]; attachments?: ContextAttachment[]; projectId?: string; workflowId?: string; collaborators?: string[]; teamIds?: string[]; excludedTeamIds?: string[]; excludedMembers?: string[] }): Conversation {
    const now = new Date().toISOString();
    const conversation: Conversation = {
      id: this.createId(),
      title: this.toTitle(prompt),
      artifactId: options.artifactId,
      projectId: options.projectId,
      contextIds: options.contextIds,
      attachments: options.attachments?.length ? options.attachments : undefined,
      workflowId: options.workflowId,
      collaborators: options.collaborators?.length ? [...options.collaborators] : undefined,
      teamIds: options.teamIds?.length ? [...options.teamIds] : undefined,
      excludedTeamIds: options.excludedTeamIds?.length ? [...options.excludedTeamIds] : undefined,
      excludedMembers: options.excludedMembers?.length ? [...options.excludedMembers] : undefined,
      agentId: options.agentId,
      messages: [],
      createdAt: now,
      updatedAt: now
    };
    this.save([...this.conversationsSubject.value, conversation]);
    this.sendMessage(conversation.id, prompt, options);
    return conversation;
  }

  /** Appends a user message and schedules the (mock) assistant reply. */
  sendMessage(conversationId: string, prompt: string, options: SendMessageOptions): void {
    const text = prompt.trim();
    if (!text || this.isPending(conversationId)) return;

    // Questions are waiting and the user typed instead of using the card: treat the message as the answer.
    const waiting = this.pendingClarify(conversationId);
    if (waiting && !options.skipClarify) {
      const { message, clarify } = waiting;
      this.setClarify(conversationId, message.id, { ...clarify, status: 'answered', note: text });
      options = {
        ...options,
        artifactId: clarify.artifactId,
        skipClarify: true,
        draftPrompt: `${clarify.prompt}\n\nAdditional details: ${text}`,
        answerLines: [`• Notes: ${text}`]
      };
    }

    // Guided mode with a question waiting: the message is the answer (or an aside, if it's a question to the AI).
    const asking = this.openInterview(conversationId);
    if (asking && !options.skipClarify && !options.agentId) {
      this.respondInterview(conversationId, asking.message, asking.ask, text, options);
      return;
    }

    // The chat remembers its agent, so reopening it keeps the same agent selected.
    const current = this.getConversation(conversationId);
    if (current && (current.agentId ?? null) !== (options.agentId ?? null)) this.update(conversationId, c => ({ ...c, agentId: options.agentId }));

    this.appendUser(conversationId, text);
    // With the AI platform configured: plain chat is answered by it, and documents are written by it (the
    // clarifying questions, versions and titles work as before; only the document content changes).
    if (this.aiAnswersChat() && !getAgent(options.agentId)) {
      if (isChatMode(options.artifactId)) {
        this.scheduleAiReply(conversationId, async c => [await this.aiReply(c, text, options, 'chat')]);
      } else {
        this.scheduleAiReply(conversationId, async c => [await this.withAiDrafts(c, this.buildReply(c, text, options), options.draftPrompt ?? text, options)]);
      }
      return;
    }
    this.scheduleReply(conversationId, c => [this.buildReply(c, text, options)]);
  }

  /** True when the server says chat answers come from the AI platform (GET /api/studio/ai/status). */
  aiAnswersChat(): boolean {
    return !!this.studioApi.ai()?.enabled;
  }

  // ── Guided mode: the AI learns the project one question at a time ──

  /**
   * Opens a project's guided chat: a welcome, then the first question the project brief hasn't answered.
   * Things the project already says (its description) go straight into the brief instead of being asked.
   */
  startProjectChat(projectId: string, options: { contextIds: string[]; attachments?: ContextAttachment[]; collaborators?: string[]; teamIds?: string[]; excludedTeamIds?: string[]; excludedMembers?: string[] }): Conversation {
    const project = this.projects.findProject(projectId);
    const name = project?.name ?? 'this project';
    const description = project?.description?.trim() ?? '';
    const fromDescription = !!description && !this.brief.answers(projectId).some(a => a.questionId === 'problem');
    if (fromDescription) this.brief.record(projectId, 'problem', description);

    const now = new Date().toISOString();
    const next = this.brief.next(projectId);
    const known = this.brief.lines(projectId);
    const intro = known.length && !fromDescription
      ? `Welcome back to **${name}**. I already know:\n${known.map(l => `• ${l}`).join('\n')}`
      : `Welcome to **${name}**! I’ll ask a few quick questions to understand the project, one at a time.` +
        (fromDescription ? `\n\nFrom your description I already have the problem: “${this.truncate(description, 140).replace(/[.!]+$/, '')}”, so I’ll skip that one.` : '');
    const how = next
      ? `\n\nPick an answer, type your own, or skip. Prefer to just talk? Switch to **Chat** in the prompt bar at any time. I’ll remember what you’ve told me in every chat for this project.`
      : `\n\nThere’s nothing more I need to ask, so let’s just talk. Ask me anything, or pick a document type in the prompt bar.`;

    const messages: AiMessage[] = [{ ...this.aiBase(), id: this.messageId('assistant'), content: intro + how, timestamp: now, metadata: { guided: true } }];
    if (next) messages.push(this.askMessage(next.question, next.index, next.total, ''));

    const conversation: Conversation = {
      id: this.createId(),
      title: `Getting started with ${name}`,
      artifactId: CHAT_ARTIFACT_ID,
      projectId,
      contextIds: options.contextIds,
      attachments: options.attachments?.length ? options.attachments : undefined,
      collaborators: options.collaborators?.length ? [...options.collaborators] : undefined,
      teamIds: options.teamIds?.length ? [...options.teamIds] : undefined,
      excludedTeamIds: options.excludedTeamIds?.length ? [...options.excludedTeamIds] : undefined,
      excludedMembers: options.excludedMembers?.length ? [...options.excludedMembers] : undefined,
      mode: next ? 'guided' : 'chat',
      messages,
      createdAt: now,
      updatedAt: now
    };
    this.save([...this.conversationsSubject.value, conversation]);
    return conversation;
  }

  /**
   * Switch between guided questions and free chat. Chat pauses the waiting question; Guided picks up at the
   * next question the brief hasn't answered (questions answered in any chat of the project are never re-asked).
   */
  setMode(id: string, mode: ChatMode): void {
    const c = this.getConversation(id);
    if (!c || (c.mode ?? 'chat') === mode || this.isPending(id)) return;

    if (mode === 'chat') {
      const open = this.openInterview(id);
      if (open) this.setInterview(id, open.message.id, { ...open.ask, status: 'paused' });
      this.update(id, x => ({ ...x, mode: 'chat' }));
      this.appendEvent(id, 'Switched to chat. Questions are paused; switch back to Guided to continue.', { mode: 'chat' });
      return;
    }

    this.update(id, x => ({ ...x, mode: 'guided' }));
    this.appendEvent(id, 'Switched to guided questions', { mode: 'guided' });
    const projectId = c.projectId;
    const next = projectId ? this.brief.next(projectId) : null;
    if (next) {
      const lead = this.brief.answers(projectId).length ? 'Picking up where we left off.' : 'Let’s start with the basics.';
      this.appendMessage(id, this.askMessage(next.question, next.index, next.total, lead));
    } else {
      this.appendMessage(id, this.briefComplete(c, 'I’ve already asked everything I need.'));
    }
  }

  /** The question in this chat that is waiting for an answer (Guided mode only). */
  openInterview(conversationId: string): { message: AiMessage; ask: InterviewAsk } | null {
    const c = this.getConversation(conversationId);
    if (!c || c.mode !== 'guided') return null;
    for (let i = c.messages.length - 1; i >= 0; i--) {
      const ask = interviewOf(c.messages[i]);
      if (ask) return ask.status === 'open' ? { message: c.messages[i], ask } : null;
    }
    return null;
  }

  /** Answer from the question card: a picked option (or several), or null to skip. */
  answerInterview(conversationId: string, messageId: string, answer: string | null, options: SendMessageOptions): void {
    const open = this.openInterview(conversationId);
    if (!open || open.message.id !== messageId || this.isPending(conversationId)) return;
    this.respondInterview(conversationId, open.message, open.ask, answer, options, true);
  }

  /**
   * The user answered (or skipped) the waiting question: save it to the project brief, acknowledge it and ask
   * the next one, or wrap up with the brief. A typed question to the AI is answered first, then the same
   * question is asked again so the interview carries on.
   */
  private respondInterview(conversationId: string, message: AiMessage, ask: InterviewAsk, answer: string | null, options: SendMessageOptions, fromCard = false): void {
    const conversation = this.getConversation(conversationId);
    const projectId = conversation?.projectId;
    if (!conversation || !projectId) return;
    const text = answer?.trim() ?? '';

    if (!fromCard && looksLikeQuestion(text)) {
      this.setInterview(conversationId, message.id, { ...ask, status: 'paused' });
      this.appendUser(conversationId, text);
      const q = { id: ask.questionId, label: '', text: ask.text, hint: ask.hint, options: ask.options, multi: ask.multi } as InterviewQuestion;
      const reAsk = () => this.askMessage(q, ask.index, ask.total, 'Back to my question when you’re ready:');
      if (this.aiAnswersChat()) {
        this.scheduleAiReply(conversationId, async c => {
          const answer = await this.aiReply(c, text, options, 'aside');
          return [{ ...answer, metadata: { ...(answer.metadata ?? {}), guided: true } }, reAsk()];
        });
        return;
      }
      this.scheduleReply(conversationId, () => {
        const reply = this.asideReply(text, this.brief.lines(projectId), options);
        return [{ ...this.aiBase(), content: reply, metadata: { guided: true } }, reAsk()];
      });
      return;
    }

    this.setInterview(conversationId, message.id, { ...ask, status: text ? 'answered' : 'skipped', answer: text || undefined });
    this.brief.record(projectId, ask.questionId, text);
    this.appendUser(conversationId, text || 'Skip this question');
    this.scheduleReply(conversationId, c => {
      const label = this.brief.label(ask.questionId);
      const ack = text ? `Got it. **${label}:** ${this.truncate(text, 120)}.` : 'No problem, we can come back to that later.';
      const next = this.brief.next(projectId);
      if (next) return [this.askMessage(next.question, next.index, next.total, ack)];
      this.update(conversationId, x => ({ ...x, mode: 'chat' }));
      return [this.briefComplete(c, ack)];
    });
  }

  /** A question to the AI in the middle of the guided questions: answer it briefly, using what the brief already says. */
  private asideReply(prompt: string, brief: string[], options: SendMessageOptions): string {
    const topic = this.truncate(prompt.replace(/\s+/g, ' ').trim(), 80);
    const known = brief.length ? ` Going by what you’ve told me so far (${brief.slice(0, 2).join('; ')}),` : '';
    const n = options.contextNames.length;
    const grounded = n ? ` I’ll check it against the ${n} context item${n === 1 ? '' : 's'} in this chat too.` : '';
    return `Good question: “${topic}”.${known} I’d answer it in terms of what changes for your users and how you’d measure it.${grounded} ` +
      `We can dig into it properly in **Chat** mode whenever you like.`;
  }

  /** Wrap-up: the brief so far, saved to Product Memory, and what to do next. The chat carries on in Chat mode. */
  private briefComplete(c: Conversation, lead: string): AiMessage {
    const projectId = c.projectId ?? '';
    const name = this.projects.findProject(projectId)?.name ?? 'this project';
    const lines = this.brief.lines(projectId);
    if (lines.length) this.brief.saveToMemory(projectId, name);
    const body = lines.length
      ? `Here’s the **project brief** I’ll use in every chat for ${name}:\n${lines.map(l => `• ${l}`).join('\n')}\n\nIt’s saved to Product Memory, so you won’t have to repeat any of it.`
      : `You skipped the questions, which is fine. Tell me about ${name} whenever you like.`;
    return {
      ...this.aiBase(),
      content: `${lead}\n\nThat’s everything I need for now. ${body}\n\nWe’re in **Chat** mode now: ask me anything, or pick a next step.`,
      metadata: { nextSteps: INTERVIEW_NEXT_STEPS, guided: true }
    };
  }

  private askMessage(q: InterviewQuestion, index: number, total: number, lead: string): AiMessage {
    const ask: InterviewAsk = { questionId: q.id, text: q.text, hint: q.hint, options: [...q.options], multi: q.multi, index, total, status: 'open' };
    return { ...this.aiBase(), id: this.messageId('ask'), content: `${lead ? lead + '\n\n' : ''}**${q.text}**`, metadata: { interview: ask, guided: true } };
  }

  private setInterview(conversationId: string, messageId: string, ask: InterviewAsk): void {
    this.update(conversationId, c => ({
      ...c,
      messages: c.messages.map(m => (m.id === messageId ? { ...m, metadata: { ...(m.metadata ?? {}), interview: ask } } : m))
    }));
  }

  private appendUser(conversationId: string, text: string): void {
    this.appendMessage(conversationId, { id: this.messageId('user'), role: 'user', content: text, timestamp: new Date().toISOString() });
  }

  private appendEvent(conversationId: string, content: string, metadata: Record<string, unknown>): void {
    this.appendMessage(conversationId, { id: this.messageId('event'), role: 'event', content, timestamp: new Date().toISOString(), metadata });
  }

  /** Simulated thinking time with progress, then the reply message(s) land in the chat. */
  private scheduleReply(conversationId: string, build: (c: Conversation) => AiMessage[]): void {
    this.setPending(conversationId, true);
    const startedAt = Date.now();
    const ticker = window.setInterval(() => {
      const pct = Math.min(95, Math.round(((Date.now() - startedAt) / RESPONSE_DELAY_MS) * 100));
      this.generationProgress.update(p => ({ ...p, [conversationId]: pct }));
    }, PROGRESS_TICK_MS);

    window.setTimeout(() => {
      window.clearInterval(ticker);
      const conversation = this.getConversation(conversationId);
      if (conversation) {
        for (const m of build(conversation)) this.appendMessage(conversationId, { ...m, id: m.id || this.messageId('assistant'), timestamp: new Date().toISOString() });
      }
      this.generationProgress.update(({ [conversationId]: _done, ...rest }) => rest);
      this.setPending(conversationId, false);
      this.replyArrived.next(conversationId);
    }, RESPONSE_DELAY_MS);
  }

  /**
   * Like scheduleReply, for answers that come from the server: progress runs while the AI service works (it
   * slows towards 95% instead of finishing on a timer), and the reply lands as soon as it arrives.
   */
  private scheduleAiReply(conversationId: string, produce: (c: Conversation) => Promise<AiMessage[]>): void {
    const conversation = this.getConversation(conversationId);
    if (!conversation) return;
    this.setPending(conversationId, true);
    const startedAt = Date.now();
    const ticker = window.setInterval(() => {
      const secs = (Date.now() - startedAt) / 1000;
      const pct = Math.min(95, Math.round(95 * (1 - Math.exp(-secs / 6))));
      this.generationProgress.update(p => ({ ...p, [conversationId]: pct }));
    }, PROGRESS_TICK_MS);
    void produce(conversation)
      .then(messages => {
        for (const m of messages) this.appendMessage(conversationId, { ...m, id: m.id || this.messageId('assistant'), timestamp: new Date().toISOString() });
      })
      .finally(() => {
        window.clearInterval(ticker);
        this.generationProgress.update(({ [conversationId]: _done, ...rest }) => rest);
        this.setPending(conversationId, false);
        this.replyArrived.next(conversationId);
      });
  }

  /**
   * Asks the AI platform (through the Product Studio API, which adds the project's facts). Sends the recent
   * conversation as history. A failure becomes a reply that says what went wrong, so nothing is silently faked.
   */
  private async aiReply(c: Conversation, text: string, options: SendMessageOptions, kind: 'chat' | 'aside'): Promise<AiMessage> {
    const turns = c.messages.filter(m => m.role !== 'event' && m.content.trim() && !m.metadata?.['aiError']);
    // The newest turn is the message being answered; it goes as the prompt, not as history.
    const history = turns.slice(0, -1).slice(-20).map(m => ({
      role: m.role === 'user' ? 'user' as const : 'assistant' as const,
      content: m.content.slice(0, 4000)
    }));
    try {
      const res = await this.studioApi.aiChat({ projectId: c.projectId, prompt: text, history, contextNames: options.contextNames.slice(0, 20), kind });
      return {
        ...this.aiBase(),
        content: res.answer,
        metadata: { ai: { provider: res.provider, model: res.model, executionId: res.executionId, sources: res.sources, retrieval: res.retrieval ?? null } }
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Unknown error.';
      return {
        ...this.aiBase(),
        content: `I couldn’t get an answer from the AI service. ${reason}\n\nSend your message again to retry.`,
        metadata: { aiError: true }
      };
    }
  }

  /**
   * Replaces the template content of the drafts in `reply` with documents written by the AI. A revision sends the
   * previous version for the AI to change. If the AI fails, the template draft stays and the reply says why.
   */
  private async withAiDrafts(c: Conversation, reply: AiMessage, request: string, options: SendMessageOptions): Promise<AiMessage> {
    if (!reply.artifacts?.length) return reply; // e.g. clarifying questions first
    const earlier = c.messages.flatMap(m => m.artifacts ?? []);
    const artifacts: Artifact[] = [];
    let ai: { provider: string; model: string | null; executionId: string } | null = null;
    const failures: string[] = [];
    for (const a of reply.artifacts) {
      const previous = [...earlier].reverse().find(p => p.type === a.type && p.version === a.version - 1);
      try {
        const res = await this.studioApi.aiDraft({
          projectId: c.projectId, type: a.type, request, current: previous?.content, contextNames: options.contextNames.slice(0, 20)
        });
        const content = composeArtifactContent(a.title, request, res.body, options.contextNames);
        const history = a.history?.length ? [{ ...a.history[0], content }, ...a.history.slice(1)] : a.history;
        artifacts.push({ ...a, content, history });
        ai = { provider: res.provider, model: res.model, executionId: res.executionId };
      } catch (err) {
        failures.push(err instanceof Error ? err.message : 'Unknown error.');
        artifacts.push(a);
      }
    }
    const note = failures.length
      ? `\n\n**The AI service didn’t write this draft.** ${failures[0]} It uses the built-in template instead; send your message again to retry.`
      : '';
    return { ...reply, content: reply.content + note, artifacts, metadata: { ...(reply.metadata ?? {}), ...(ai ? { ai: { ...ai, sources: [], retrieval: null } } : {}), ...(failures.length ? { aiError: true } : {}) } };
  }

  private aiBase(): AiMessage {
    return { id: '', role: 'agent', agentName: 'Product Studio AI', agentAvatar: '✦', content: '', timestamp: new Date().toISOString() };
  }

  private messageId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  findArtifact(conversationId: string, artifactId: string): Artifact | undefined {
    return this.getConversation(conversationId)
      ?.messages.flatMap(m => m.artifacts || [])
      .find(a => a.id === artifactId);
  }

  /** Applies `fn` to one artifact inside a conversation and persists the result. */
  updateArtifact(conversationId: string, artifactId: string, fn: (a: Artifact) => Artifact): void {
    this.update(conversationId, c => ({
      ...c,
      updatedAt: new Date().toISOString(),
      messages: c.messages.map(m =>
        m.artifacts?.some(a => a.id === artifactId)
          ? { ...m, artifacts: m.artifacts.map(a => (a.id === artifactId ? fn(a) : a)) }
          : m
      )
    }));
  }

  renameConversation(id: string, title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    this.update(id, c => ({ ...c, title: trimmed }));
  }

  /** Golden workflow (or none) for this chat. */
  setWorkflow(id: string, workflowId: string | null): void {
    this.update(id, c => ({ ...c, workflowId: workflowId ?? undefined }));
  }

  /** Teams added to this chat. */
  setTeams(id: string, teamIds: string[]): void {
    this.update(id, c => ({ ...c, teamIds: teamIds.length ? [...teamIds] : undefined }));
  }

  /** Project teams and team members taken out of this chat. */
  setExclusions(id: string, excludedTeamIds: string[], excludedMembers: string[]): void {
    this.update(id, c => ({
      ...c,
      excludedTeamIds: excludedTeamIds.length ? [...excludedTeamIds] : undefined,
      excludedMembers: excludedMembers.length ? [...excludedMembers] : undefined
    }));
  }

  /** People invited to collaborate on this chat. */
  setCollaborators(id: string, names: string[]): void {
    this.update(id, c => ({ ...c, collaborators: names.length ? [...names] : undefined }));
  }

  /**
   * Note in the chat timeline when someone joins or leaves ("Mobile squad (3 people) joined this chat").
   * Undoing a change right away (add then remove the same team or person) removes the note instead of adding another.
   */
  addMembershipEvent(id: string, subject: string, joined: boolean, detail?: string): void {
    this.update(id, c => {
      const last = c.messages[c.messages.length - 1];
      const ev = last?.role === 'event' ? (last.metadata?.['membership'] as { subject: string; joined: boolean } | undefined) : undefined;
      if (ev && ev.subject === subject && ev.joined !== joined) {
        return { ...c, messages: c.messages.slice(0, -1) };
      }
      const message: AiMessage = {
        id: `event-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
        role: 'event',
        content: joined ? `${subject}${detail ? ` (${detail})` : ''} joined this chat` : `${subject} left this chat`,
        timestamp: new Date().toISOString(),
        metadata: { membership: { subject, joined } }
      };
      return { ...c, messages: [...c.messages, message] };
    });
  }

  /** Context grounding a chat changed mid-conversation (Add context / remove) — keep it with the chat. */
  updateContext(id: string, contextIds: string[], attachments: ContextAttachment[]): void {
    this.update(id, c => ({ ...c, contextIds: [...contextIds], attachments: attachments.length ? [...attachments] : undefined }));
  }

  /**
   * Moves a chat into a project (or out of one, with null). Its artifacts move with it, and its context
   * becomes `contextIds` / `attachments` (the caller merges in the project's defaults).
   */
  moveToProject(id: string, projectId: string | null, contextIds: string[], attachments: ContextAttachment[]): void {
    this.update(id, c => ({
      ...c,
      projectId: projectId ?? undefined,
      contextIds: [...contextIds],
      attachments: attachments.length ? [...attachments] : undefined,
      messages: c.messages.map(m => (m.artifacts?.length ? { ...m, artifacts: m.artifacts.map(a => ({ ...a, projectId: projectId ?? '' })) } : m))
    }));
  }

  deleteConversation(id: string): void {
    this.save(this.conversationsSubject.value.filter(c => c.id !== id));
  }

  private appendMessage(id: string, message: AiMessage): void {
    this.update(id, c => ({ ...c, messages: [...c.messages, message], updatedAt: message.timestamp }));
  }

  private update(id: string, fn: (c: Conversation) => Conversation): void {
    this.save(this.conversationsSubject.value.map(c => (c.id === id ? fn(c) : c)));
  }

  private setPending(id: string, pending: boolean): void {
    const next = new Set(this.pendingSubject.value);
    pending ? next.add(id) : next.delete(id);
    this.pendingSubject.next(next);
  }

  /**
   * First reply kicks off the artifact workflow and produces draft artifacts.
   * Follow-ups behave like a normal chat: they refine existing drafts (bumping
   * the version) or add a new draft when a different artifact is selected.
   */
  /** The latest clarifying-questions message still waiting for answers, if any. */
  pendingClarify(conversationId: string): { message: AiMessage; clarify: ClarifyRequest } | null {
    const c = this.getConversation(conversationId);
    if (!c) return null;
    for (let i = c.messages.length - 1; i >= 0; i--) {
      const clarify = clarifyOf(c.messages[i]);
      if (clarify) return clarify.status === 'pending' ? { message: c.messages[i], clarify } : null;
    }
    return null;
  }

  /**
   * Human in the loop: answer (or skip) the clarifying questions, then draft the document from the
   * original request plus the answers. `answers` null = skip and draft with sensible defaults.
   */
  answerClarify(conversationId: string, messageId: string, answers: Record<string, string[]> | null, options: SendMessageOptions): void {
    const c = this.getConversation(conversationId);
    const message = c?.messages.find(m => m.id === messageId);
    const clarify = clarifyOf(message);
    if (!c || !message || !clarify || clarify.status !== 'pending' || this.isPending(conversationId)) return;

    const answered: ClarifyRequest = answers
      ? { ...clarify, status: 'answered', answers: Object.fromEntries(Object.entries(answers).filter(([, v]) => v.length)) }
      : { ...clarify, status: 'skipped' };
    this.setClarify(conversationId, messageId, answered);

    const lines = answers ? clarifySummary(answered) : [];
    const label = getArtifactLabel(clarify.artifactId).toLowerCase();
    const userText = lines.length ? `Here are my answers for the ${label}:\n${lines.join('\n')}` : `Skip the questions and draft the ${label} now.`;
    this.sendMessage(conversationId, userText, {
      ...options,
      artifactId: clarify.artifactId,
      skipClarify: true,
      draftPrompt: lines.length ? `${clarify.prompt}\n\n${lines.map(l => l.replace(/^• /, '')).join('; ')}` : clarify.prompt,
      answerLines: lines
    });
  }

  private setClarify(conversationId: string, messageId: string, clarify: ClarifyRequest): void {
    this.update(conversationId, c => ({
      ...c,
      messages: c.messages.map(m => (m.id === messageId ? { ...m, metadata: { ...(m.metadata ?? {}), clarify } } : m))
    }));
  }

  private buildReply(conversation: Conversation, prompt: string, options: SendMessageOptions): AiMessage {
    const previousArtifacts = conversation.messages.flatMap(m => m.artifacts || []);
    // Guided-mode messages (welcome, questions, wrap-up) aren't replies to a request: the first real answer still counts as first.
    const isFirstReply = !conversation.messages.some(m => m.role !== 'user' && m.role !== 'event' && !clarifyOf(m) && !m.metadata?.['guided']);
    const now = new Date().toISOString();
    const base = {
      id: `assistant-${Date.now()}`,
      role: 'agent' as const,
      agentName: 'Product Studio AI',
      agentAvatar: '✦',
      timestamp: now
    };

    // An agent from the catalog runs the message: it drafts its document type, or returns its run plan.
    const agent = getAgent(options.agentId);
    if (agent) return this.agentReply(agent, conversation, prompt, options, previousArtifacts, isFirstReply, base);

    // The project brief (from guided questions) grounds every draft, and answers questions the draft would ask.
    const briefLines = this.brief.lines(conversation.projectId);
    const known = this.brief.known(conversation.projectId);
    if (briefLines.length && !isChatMode(options.artifactId)) {
      options = { ...options, contextNames: [`Project brief (${briefLines.length} answer${briefLines.length === 1 ? '' : 's'})`, ...options.contextNames] };
    }

    // Human in the loop: the first time a document type is requested in this chat, ask before drafting.
    const draftedType = previousArtifacts.some(a => a.type === toArtifactType(options.artifactId));
    if (!isChatMode(options.artifactId) && !options.skipClarify && !draftedType) {
      const label = getArtifactLabel(options.artifactId).toLowerCase();
      const all = clarifyQuestionsFor(options.artifactId);
      const fromBrief = all.filter(q => known[q.id]).map(q => `• ${q.text.replace(/\?$/, '')}: ${known[q.id]} (from the project brief)`);
      const questions = all.filter(q => !known[q.id]);
      const briefPrompt = fromBrief.length ? `${prompt}\n\nProject brief: ${briefLines.join('; ')}` : prompt;
      if (questions.length) {
        const clarify: ClarifyRequest = { artifactId: options.artifactId, prompt: briefPrompt, status: 'pending', questions };
        const already = fromBrief.length ? ` I already have ${fromBrief.length === 1 ? 'one answer' : fromBrief.length + ' answers'} from the project brief, so just these.` : '';
        return {
          ...base,
          content: `Before I draft the **${label}**, a few quick questions so it fits what you need.${already} Pick an answer for each (or add your own), then select **Generate**. You can also skip and I’ll use sensible defaults.`,
          metadata: { clarify }
        };
      }
      // The brief answers every question: draft straight away.
      options = { ...options, skipClarify: true, draftPrompt: briefPrompt, answerLines: fromBrief };
    }

    const reply = this.draftReply(conversation, options.draftPrompt ?? prompt, options, previousArtifacts, isFirstReply, base);
    if (options.answerLines?.length && !isChatMode(options.artifactId)) {
      reply.content += `\n\n**Shaped by your answers:**\n${options.answerLines.join('\n')}`;
    }
    if (options.workflowNote && !isChatMode(options.artifactId)) reply.content += `\n\n${options.workflowNote}`;
    return reply;
  }

  private draftReply(conversation: Conversation, prompt: string, options: SendMessageOptions, previousArtifacts: Artifact[], isFirstReply: boolean,
    base: Pick<AiMessage, 'id' | 'role' | 'agentName' | 'agentAvatar' | 'timestamp'>): AiMessage {
    if (isChatMode(options.artifactId)) {
      return { ...base, content: this.chatReply(prompt, options, isFirstReply, previousArtifacts.length > 0, this.brief.lines(conversation.projectId)) };
    }

    if (isFirstReply) {
      const n = options.contextNames.length;
      const contextText = n
        ? `\n\n**Grounded in context** (${n} item${n === 1 ? '' : 's'}):\n${options.contextNames.slice(0, 6).map(c => `• ${c}`).join('\n')}${n > 6 ? `\n• …and ${n - 6} more` : ''}`
        : '\n\nNo context was added, so this draft is based on your prompt alone — use **Add context** to ground it in Jira items, Confluence pages, modules, the knowledge base or a file.';
      const lifecycleText = options.lifecycle ? `\n\n**Lifecycle:** ${options.lifecycle}. I’ve aligned this draft to that phase and its success metrics.` : '';
      const shared = options.sharedWith ?? [];
      const sharedText = shared.length
        ? `\n\n**Shared with** ${this.listNames(shared)}. They can see this chat and its drafts.`
        : '';
      return {
        ...base,
        content: `I’ve started your **${getArtifactLabel(options.artifactId).toLowerCase()}** workflow.${contextText}${lifecycleText}${sharedText}\n\nOpen the draft to review, edit, check its version history or publish it — or keep refining it here. Pick a different artifact in the prompt bar to generate it from this conversation.`,
        artifacts: [this.createArtifact(options.artifactId, 1, prompt, conversation.projectId, options.contextNames)]
      };
    }

    const existing = [...previousArtifacts].reverse().find(a => a.type === toArtifactType(options.artifactId));
    const label = getArtifactLabel(options.artifactId);
    if (existing) {
      const version = existing.version + 1;
      return {
        ...base,
        content: `Got it — I’ve updated the **${label.toLowerCase()}** based on “${this.truncate(prompt, 90)}”. This is now **v${version}**.\n\nWant me to tighten another section, or generate the next artifact?`,
        artifacts: [this.refineArtifact(existing, this.createArtifact(options.artifactId, version, prompt, conversation.projectId, options.contextNames), prompt)]
      };
    }

    return {
      ...base,
      content: `Here’s a new **${label.toLowerCase()}** draft built on what we’ve covered so far in this conversation.`,
      artifacts: [this.createArtifact(options.artifactId, 1, prompt, conversation.projectId, options.contextNames)]
    };
  }

  /**
   * A catalog agent answers. Agents whose output is a Product Studio document (PRD, epic, roadmap…) draft it
   * straight away, as the agent defines it; every other agent replies with its run plan: what it will read,
   * what it will produce and whether this chat already has the context it needs.
   */
  private agentReply(agent: AgentIndexEntry, conversation: Conversation, prompt: string, options: SendMessageOptions, previousArtifacts: Artifact[],
    isFirstReply: boolean, base: Pick<AiMessage, 'id' | 'role' | 'agentName' | 'agentAvatar' | 'timestamp'>): AiMessage {
    const kind = AGENT_KINDS[agent.kind].label;
    const header = `**${agent.name}** · ${kind} · ${phaseLabel(agentPhase(agent))}`;
    const agentBase = { ...base, agentName: agent.name, agentAvatar: '⚙' };
    const n = options.contextNames.length;
    const artifactId = AGENT_ARTIFACTS[agent.name];

    if (artifactId) {
      const draft = this.draftReply(conversation, options.draftPrompt ?? prompt, { ...options, artifactId, skipClarify: true }, previousArtifacts, isFirstReply, agentBase);
      draft.content = `${header}\n${agent.summary}.\n\n${draft.content}`;
      return draft;
    }

    const grounding = n
      ? `**Using** the ${n} context item${n === 1 ? '' : 's'} in this chat as its inputs:\n${options.contextNames.slice(0, 4).map(c => `• ${c}`).join('\n')}${n > 4 ? `\n• …and ${n - 4} more` : ''}`
      : 'This chat has no context yet. Add the inputs above with **Add context** (or **+**) so the agent works from your sources rather than the prompt alone.';
    return {
      ...agentBase,
      content: `${header}\n${agent.summary}.\n\n**Run plan for** “${this.truncate(prompt.replace(/\s+/g, ' ').trim(), 90)}”\n\n` +
        `**Reads:** ${agent.inputs}\n\n**Produces:** ${agent.outputs}\n\n${grounding}\n\n` +
        `Its tools, knowledge bases and guardrails are listed in the **Agent Catalog**. Remove the agent from the prompt bar to go back to plain chat.`
    };
  }

  /** Plain conversation (Chat mode): answer in the thread, no draft — offer a document only as a next step. */
  private chatReply(prompt: string, options: SendMessageOptions, isFirstReply: boolean, hasDrafts: boolean, brief: string[] = []): string {
    const topic = this.truncate(prompt.replace(/\s+/g, ' ').trim(), 80);
    const n = options.contextNames.length;
    const grounded = n ? `\n\nI’m using the **${n} context item${n === 1 ? '' : 's'}** you added.` : '';
    const lifecycle = options.lifecycle ? `\n\n**Where the project is:** ${options.lifecycle}.` : '';

    // The project brief already answers the basics: build on it instead of asking again.
    if (isFirstReply && brief.length) {
      return `On “${topic}”, here’s what I’m working from in the project brief:\n\n${brief.slice(0, 5).map(l => `• ${l}`).join('\n')}${grounded}${lifecycle}\n\n` +
        `Given that, I’d settle the riskiest assumption first, then shape the scope around it. Ask me anything, or pick **PRD**, **Roadmap** or another type from **Chat** in the prompt bar and I’ll draft it from the brief.`;
    }

    if (isFirstReply) {
      return `Happy to think this through with you. On “${topic}”, here’s where I’d start:\n\n` +
        `• **Who is this for?** The user or team with the problem, and how they handle it today.\n` +
        `• **What does success look like?** One or two outcomes you could measure.\n` +
        `• **What’s fixed?** Deadlines, budget, tech or compliance limits.${grounded}${lifecycle}\n\n` +
        `Tell me more, or ask me anything. When you want a document, choose **PRD**, **Epic**, **Roadmap** or another type from **Chat** in the prompt bar and I’ll draft it from this conversation.`;
    }

    const nudge = hasDrafts
      ? 'Want me to fold this into the draft? Pick its type in the prompt bar and send.'
      : 'Keep going, or pick a document type in the prompt bar when you’re ready to turn this into a draft.';
    return `Got it — “${topic}”. That helps narrow things down.${grounded}\n\n` +
      `My suggestion: settle the riskiest assumption first, then shape the scope around it. ${nudge}`;
  }

  /**
   * An AI refinement is the next version of the same document: keep its title and full version history
   * (so History/Compare show what the AI changed), and send published docs back to review.
   */
  private refineArtifact(previous: Artifact, next: Artifact, prompt: string): Artifact {
    const base = previous.history?.length
      ? previous.history
      : [{ version: previous.version, content: previous.content, savedAt: previous.updatedAt, label: `Version ${previous.version}` }];
    return {
      ...next,
      title: previous.title,
      status: previous.status === 'draft' ? 'draft' : 'review',
      createdAt: previous.createdAt,
      history: [{ version: next.version, content: next.content, savedAt: next.updatedAt, label: `Version ${next.version} (AI: “${this.truncate(prompt, 40)}”)` }, ...base]
    };
  }

  private createArtifact(optionId: string, version: number, prompt: string, projectId?: string, context: string[] = []): Artifact {
    const now = new Date().toISOString();
    const type = toArtifactType(optionId);
    const title = `${getArtifactLabel(optionId)} draft`;
    const content = buildArtifactContent(type, title, prompt, context);
    return {
      id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      content,
      history: [{ version, content, savedAt: now, label: `Version ${version} (generated)` }],
      status: 'draft',
      version,
      createdAt: now,
      updatedAt: now,
      projectId: projectId ?? '',
      tags: []
    };
  }

  private toTitle(prompt: string): string {
    return this.truncate(prompt.replace(/\s+/g, ' ').trim(), 48) || 'New conversation';
  }

  private truncate(text: string, max: number): string {
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
  }

  /** "A", "A and B", "A, B and 2 others". */
  private listNames(names: string[]): string {
    const bold = names.map(n => `**${n}**`);
    if (bold.length <= 2) return bold.join(' and ');
    if (bold.length === 3) return `${bold[0]}, ${bold[1]} and ${bold[2]}`;
    return `${bold[0]}, ${bold[1]} and ${bold.length - 2} others`;
  }

  private createId(): string {
    return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  private load(): Conversation[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      // Older saves carried relatedArtifactIds (the retired "Related" option) — drop it.
      return Array.isArray(parsed) ? parsed.map(({ relatedArtifactIds: _r, ...c }: Conversation & { relatedArtifactIds?: unknown }) => c) : [];
    } catch {
      return [];
    }
  }

  private save(list: Conversation[]): void {
    this.conversationsSubject.next(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable (private mode / quota) — keep in-memory state */
    }
  }
}
