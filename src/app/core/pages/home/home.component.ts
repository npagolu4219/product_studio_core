import { AfterViewChecked, Component, DestroyRef, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest, map, of, switchMap } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import { ToolLogoComponent } from '../../components/tool-logo/tool-logo.component';
import { PscMockDataService } from '../../services/psc-mock-data.service';
import { ConversationService } from '../../services/conversation.service';
import { AiMessage, Artifact, Conversation, PdlcPhaseId, Project, ProjectLifecycle, Team, TeamMember } from '../../models/psc.models';
import { TeamsService } from '../../services/teams.service';
import { TourId, TourService } from '../../services/tour.service';
import { ClarifyQuestion, ClarifyRequest, clarifyOf, clarifySummary } from '../../constants/clarify-questions';
import { SyncNoticeService } from '../../services/studio/sync-notice.service';
import { StudioApiService } from '../../services/studio/studio-api.service';
import { ChatMode, InterviewAsk, NextStep, interviewOf, nextStepsOf } from '../../constants/project-interview';
import { PDLC_PHASES, PdlcDeliverable, PdlcPhase, pdlcPhase } from '../../constants/pdlc';
import { ProjectLifecycleService } from '../../services/project-lifecycle.service';
import { KnowledgeKind, KnowledgeRef } from '../../models/product-memory.models';
import { KNOWLEDGE_KIND_META, ProductMemoryService } from '../../services/product-memory.service';
import { ArtifactCanvasService } from '../../services/artifact-canvas.service';
import { ChatOrganizerService } from '../../services/chat-organizer.service';
import { CONTEXT_KIND_ICON, CONTEXT_SOURCES, ContextAttachment, ContextSourceKind, ContextSourceMeta, ContextSourcesService } from '../../services/context-sources.service';
import { PromptRefinerService } from '../../services/prompt-refiner.service';
import { CURRENT_USER } from '../../constants/current-user';
import { ArtifactCanvasComponent } from '../../components/artifact-canvas/artifact-canvas.component';
import { ArtifactToolbarComponent } from '../../components/artifact-toolbar/artifact-toolbar.component';
import { initials, projectGradient } from '../../constants/project-visuals';
import {
  COMPOSER_OPTIONS,
  getArtifactIconName,
  getArtifactLabel,
  getArtifactOption,
  getArtifactShortLabel,
  isArtifactOptionId,
  isChatMode
} from '../../constants/artifact-options';
import { GOLDEN_WORKFLOWS, GoldenWorkflow, getWorkflow, workflowStepIndex, workflowSummary } from '../../constants/golden-workflows';
import {
  AGENT_ARTIFACTS, AGENT_KINDS, AGENT_TRACKS, AgentIndexEntry, AgentPhase, AgentTrack, agentCount, getAgent, groupByPhase, phaseLabel, searchAgents
} from '../../constants/agent-catalog';
import { FEATURES } from '../../constants/features';

type PromptMenu = 'project' | 'artifact' | 'context' | 'move' | 'team' | 'agents';
/** One row in the Golden workflow menu: chat only, a workflow, or a single document. */
interface ModeEntry { kind: 'chat' | 'workflow' | 'doc'; id: string; label: string; desc?: string; icon: string; }
/** Tabs in a project's header. The left panel holds only the chat history. */
export type ProjectTab = 'chat' | 'context' | 'documents';
/** A document drafted in one of the project's chats (latest version per chat + type). */
interface ProjectDocument { artifact: Artifact; chat: Conversation; }
/** Screen inside the Add context popover: the source list, or one source's picker. */
type ContextView = 'root' | ContextSourceKind | 'kb';

interface RouteState {
  artifactId: string | null;
  conversationId: string | null;
  openArtifactId: string | null;
  /** ?project=<id> on a new chat scopes it to that project. */
  projectId: string | null;
  /** ?kickoff=1 (from the New Project wizard) pre-fills a first prompt for the project. */
  kickoff: boolean;
  /** ?guided=1 (right after a project is created) opens the project's guided chat. */
  guided?: boolean;
  /** ?prompt=… pre-fills the prompt (e.g. "Iterate in chat" from the Repository). */
  prompt?: string | null;
  /** ?context=<memoryId> ("Use in chat" on Product Memory) pre-selects that item as knowledge. */
  contextId: string | null;
  /** ?agent=<name> ("Use in chat" on the Agent Catalog) selects that agent for the new chat. */
  agentId?: string | null;
  conversation?: Conversation;
  pending: boolean;
}

@Component({
  selector: 'app-psc-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    RouterLink,
    ArtifactCanvasComponent,
    ArtifactToolbarComponent,
    ToolLogoComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss', './home-project-workspace.scss', './home-prompt-bar.scss', './home-landing.scss', '../../styles-shared/project-cards.scss', './home-clarify.scss']
})
export class HomeComponent implements OnInit, AfterViewChecked, OnDestroy {
  @ViewChild('messageList') private messageList?: ElementRef<HTMLElement>;
  @ViewChild('promptInput') private promptInput?: ElementRef<HTMLTextAreaElement>;

  @ViewChild('homeRoot') private homeRoot?: ElementRef<HTMLElement>;
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  /** Workspace load / save problems from the studio API (the landing adapts when the workspace couldn't load). */
  readonly sync = inject(SyncNoticeService);

  private readonly studioApi = inject(StudioApiService);

  /** The model answering chat, drafts and Refine; null when the AI platform isn't configured. */
  get aiModel(): string | null {
    const ai = this.studioApi.ai();
    return ai?.enabled ? ai.model ?? ai.provider : null;
  }

  /** Retrieval settings when the server searches documents for chat answers. */
  get retrieval(): { mode: 'HYBRID' | 'STRICT' | null; defaultCollections: string[] } | null {
    const r = this.studioApi.ai()?.retrieval;
    return r?.enabled ? r : null;
  }

  ragEditing = false;
  ragDraft = '';
  ragError = '';

  editRag(): void {
    this.ragDraft = (this.workspaceProject?.ragCollections ?? []).join(', ');
    this.ragError = '';
    this.ragEditing = true;
  }

  /** Saves the project's collections (checked like the server does; the server has the final say). */
  saveRag(): void {
    const p = this.workspaceProject;
    if (!p) return;
    const names = [...new Set(this.ragDraft.split(',').map(n => n.trim()).filter(Boolean))];
    const bad = names.find(n => !/^[A-Za-z0-9][A-Za-z0-9._-]{1,61}[A-Za-z0-9]$/.test(n));
    if (bad) { this.ragError = `“${bad}” isn’t a valid collection name: use 3–63 letters, digits, dots, dashes or underscores.`; return; }
    if (names.length > 10) { this.ragError = 'Use at most 10 collections.'; return; }
    this.mockData.updateProject(p.id, { ragCollections: names });
    this.ragEditing = false;
  }

  /** Provenance of an answer from the AI platform (model, execution id, retrieved sources), if it is one. */
  aiMeta(m: AiMessage): {
    provider: string; model: string | null; executionId: string; sources: { title: string; snippet: string }[];
    retrieval?: { used: boolean; collections: string[]; mode: string | null } | null;
  } | null {
    return (m.metadata?.['ai'] as ReturnType<HomeComponent['aiMeta']>) ?? null;
  }
  private readonly destroyRef = inject(DestroyRef);
  readonly canvas = inject(ArtifactCanvasService);
  private shouldScroll = false;
  private dragStart: { x: number; width: number } | null = null;

  messages: AiMessage[] = [];
  activeConversation: Conversation | null = null;
  promptText = '';
  /** New chats start on the first golden workflow's first document (there is no chat-only mode). */
  selectedArtifact = GOLDEN_WORKFLOWS[0].steps[0];
  selectedContextIds: string[] = [];
  /** Project the current chat belongs to (null = not tied to a project). */
  selectedProjectId: string | null = null;
  isListening = false;
  isTyping = false;
  /**
   * Short status line under the prompt bar. Clears itself after 4 s, except the "choose a project" prompt,
   * which stays until a project is picked.
   */
  private feedbackText = '';
  private feedbackTimer = 0;
  get voiceMessage(): string {
    return this.feedbackText;
  }
  set voiceMessage(text: string) {
    this.feedbackText = text;
    window.clearTimeout(this.feedbackTimer);
    if (text && !this.sendAfterProject) this.feedbackTimer = window.setTimeout(() => (this.feedbackText = ''), 4000);
  }
  /** Errors read as errors; everything else is a neutral note. */
  get feedbackIsError(): boolean {
    return /couldn’t|not supported/i.test(this.feedbackText);
  }
  isResizing = false;

  /** Chat first, then the documents it can create. */
  readonly artifactOptions = COMPOSER_OPTIONS;

  // ── Golden workflow picker ──
  /** Golden workflow the next message follows (null = chat only, or a single document). */
  selectedWorkflowId: string | null = GOLDEN_WORKFLOWS[0].id;
  readonly menuEntries: ModeEntry[] = [
    ...GOLDEN_WORKFLOWS.map(w => ({ kind: 'workflow' as const, id: w.id, label: w.label, desc: workflowSummary(w), icon: w.icon })),
    ...COMPOSER_OPTIONS.filter(o => !isChatMode(o.id)).map(o => ({ kind: 'doc' as const, id: o.id, label: o.label, icon: o.iconName }))
  ];

  get activeWorkflow(): GoldenWorkflow | undefined {
    return getWorkflow(this.selectedWorkflowId);
  }

  /** 0-based step the next message drafts, in the active workflow. */
  get workflowStep(): number {
    const w = this.activeWorkflow;
    return w ? Math.max(0, w.steps.indexOf(this.selectedArtifact)) : 0;
  }

  get pickerCaption(): string {
    return this.activeWorkflow ? 'Golden workflow' : 'Single document';
  }

  get pickerValue(): string {
    const w = this.activeWorkflow;
    if (w) return `${w.label} · ${this.workflowStep + 1}/${w.steps.length}`;
    return isChatMode(this.selectedArtifact) ? 'Chat only' : getArtifactShortLabel(this.selectedArtifact);
  }

  get pickerIcon(): string {
    return this.activeWorkflow?.icon ?? getArtifactIconName(this.selectedArtifact);
  }

  isEntrySelected(e: ModeEntry): boolean {
    if (e.kind === 'workflow') return this.selectedWorkflowId === e.id;
    return !this.selectedWorkflowId && this.selectedArtifact === e.id;
  }

  selectEntry(e: ModeEntry): void {
    if (e.kind === 'workflow') this.selectWorkflow(e.id);
    else this.selectArtifact(e.id);
  }

  selectWorkflow(id: string): void {
    const w = getWorkflow(id);
    if (!w) return;
    this.selectedWorkflowId = id;
    const c = this.activeConversation;
    const step = c ? w.steps[workflowStepIndex(w, c.messages.flatMap(m => m.artifacts || []))] : w.steps[0];
    if (c) this.conversations.setWorkflow(c.id, id);
    this.onArtifactChange(step);
    this.openMenu = null;
    this.focusPrompt();
  }

  /**
   * What a new chat drafts: the document in the URL (/psc/home/<id>), keeping the workflow when it's one of its steps,
   * otherwise the default golden workflow. Chat-only is no longer offered.
   */
  private applyNewChatSelection(artifactId: string | null | undefined): void {
    if (artifactId && !isChatMode(artifactId)) {
      if (!this.activeWorkflow?.steps.includes(artifactId)) this.selectedWorkflowId = null;
      this.selectedArtifact = artifactId;
      return;
    }
    const def = GOLDEN_WORKFLOWS[0];
    this.selectedWorkflowId = def.id;
    this.selectedArtifact = def.steps[0];
  }

  /** Reply footer for a workflow step: what was drafted and what comes next. */
  private workflowNote(): string | undefined {
    const w = this.activeWorkflow;
    const idx = w ? w.steps.indexOf(this.selectedArtifact) : -1;
    if (!w || idx === -1) return undefined;
    const drafted = new Set((this.activeConversation?.messages ?? []).flatMap(m => m.artifacts || []).map(a => getArtifactOption(a.type)?.id ?? a.type));
    drafted.add(this.selectedArtifact);
    const next = w.steps.find(s => !drafted.has(s));
    return next
      ? `**${w.label}** · step ${idx + 1} of ${w.steps.length}. Send your next message (even just “next”) to draft the **${getArtifactLabel(next).toLowerCase()}**.`
      : `**${w.label}** · all ${w.steps.length} documents are drafted. Ask for changes to any of them here.`;
  }

  // ── Team collaboration: teams assigned to the project, plus teams and people added to this chat ──
  private readonly teamsSvc = inject(TeamsService);
  readonly tour = inject(TourService);
  private tourTimer = 0;

  /** First visit to the Home landing or to a project workspace: start that tour once the page has settled. */
  private queueTour(): void {
    window.clearTimeout(this.tourTimer);
    const which = (): TourId | null =>
      this.canvasOpen ? 'preview' : this.conversationStarted ? null : this.projectMode ? 'project' : 'home';
    const id = which();
    if (!id || this.tour.hasSeen(id)) return;
    // The preview slides in; give it a moment so the spotlight lands on settled controls.
    this.tourTimer = window.setTimeout(() => {
      if (which() === id) this.tour.autoStart(id);
    }, id === 'preview' ? 1200 : 900);
  }
  private newChatCollaborators: string[] = [];
  private newChatTeamIds: string[] = [];
  private newChatExcludedTeamIds: string[] = [];
  private newChatExcludedMembers: string[] = [];

  /** People who can be invited individually (everyone but you), from the Teams page. */
  get teamMembers(): TeamMember[] {
    return this.teamsSvc.members().filter(m => m.name !== CURRENT_USER.name);
  }

  /** Teams assigned to this project: they join its chats by default and can be removed from a single chat. */
  get projectTeams(): Team[] {
    return this.teamsSvc.teamsForProject(this.workspaceProject?.id);
  }

  get otherTeams(): Team[] {
    const onProject = new Set(this.projectTeams.map(t => t.id));
    return this.teamsSvc.teams().filter(t => !onProject.has(t.id));
  }

  private get chatTeamIds(): string[] {
    return this.activeConversation ? this.activeConversation.teamIds ?? [] : this.newChatTeamIds;
  }

  private get excludedTeamIds(): string[] {
    return this.activeConversation ? this.activeConversation.excludedTeamIds ?? [] : this.newChatExcludedTeamIds;
  }

  private get excludedMembers(): string[] {
    return this.activeConversation ? this.activeConversation.excludedMembers ?? [] : this.newChatExcludedMembers;
  }

  isProjectTeam(t: Team): boolean {
    return this.projectTeams.some(p => p.id === t.id);
  }

  isTeamOn(t: Team): boolean {
    return this.isProjectTeam(t) ? !this.excludedTeamIds.includes(t.id) : this.chatTeamIds.includes(t.id);
  }

  /** Add or remove a team for this chat. Removing a project team only affects this chat. */
  toggleTeam(t: Team): void {
    const on = this.isTeamOn(t);
    let teamIds = this.chatTeamIds;
    let excluded = this.excludedTeamIds;
    if (this.isProjectTeam(t)) excluded = on ? [...excluded, t.id] : excluded.filter(id => id !== t.id);
    else teamIds = on ? teamIds.filter(id => id !== t.id) : [...teamIds, t.id];
    // Adding a team back brings back everyone in it.
    const members = on ? this.excludedMembers : this.excludedMembers.filter(n => !t.memberIds.some(id => this.teamsSvc.member(id)?.name === n));
    this.saveMembership(teamIds, excluded, members, this.collaborators);
    if (this.activeConversation) {
      this.conversations.addMembershipEvent(this.activeConversation.id, t.name, !on, `${t.memberIds.length} ${t.memberIds.length === 1 ? 'person' : 'people'}`);
      this.shouldScroll = true;
    }
    this.voiceMessage = on ? `${t.name} was removed from this chat.` : `${t.name} (${t.memberIds.length} ${t.memberIds.length === 1 ? 'person' : 'people'}) can now see and contribute to this chat.`;
  }

  /** Teams in this chat: the project's (unless removed) plus any added to the chat. */
  get activeTeams(): Team[] {
    return this.teamsSvc.teams().filter(t => this.isTeamOn(t));
  }

  /** The team a person joins this chat through, if any (and they haven't been removed individually). */
  viaTeam(m: TeamMember): Team | undefined {
    if (this.excludedMembers.includes(m.name)) return undefined;
    return this.activeTeams.find(t => t.memberIds.includes(m.id));
  }

  isInChat(m: TeamMember): boolean {
    return !!this.viaTeam(m) || this.isCollaborator(m.name);
  }

  /** Everyone collaborating on this chat (teams + individuals), without you. */
  get participants(): TeamMember[] {
    return this.teamMembers.filter(m => this.isInChat(m));
  }

  /** Teams, then people not already in through a team: what the AI says the chat is shared with. */
  get sharedWith(): string[] {
    const individuals = this.teamMembers.filter(m => this.isCollaborator(m.name) && !this.viaTeam(m)).map(m => m.name);
    return [...this.activeTeams.map(t => t.name), ...individuals];
  }

  /** Writes the chat's membership: to the conversation once it exists, otherwise to the new-chat draft. */
  private saveMembership(teamIds: string[], excludedTeamIds: string[], excludedMembers: string[], collaborators: string[]): void {
    if (this.activeConversation) {
      const id = this.activeConversation.id;
      this.conversations.setTeams(id, teamIds);
      this.conversations.setExclusions(id, excludedTeamIds, excludedMembers);
      this.conversations.setCollaborators(id, collaborators);
    } else {
      this.newChatTeamIds = teamIds;
      this.newChatExcludedTeamIds = excludedTeamIds;
      this.newChatExcludedMembers = excludedMembers;
      this.newChatCollaborators = collaborators;
    }
  }

  private resetNewChatMembership(): void {
    this.newChatCollaborators = [];
    this.newChatTeamIds = [];
    this.newChatExcludedTeamIds = [];
    this.newChatExcludedMembers = [];
  }

  /** Search in the Team Collaboration popover (shown once there are more than 6 people). */
  teamQuery = '';

  get showTeamSearch(): boolean {
    return this.teamMembers.length > 6;
  }

  private matchesTeamQuery(...fields: (string | undefined)[]): boolean {
    const q = this.teamQuery.trim().toLowerCase();
    return !q || fields.some(f => f?.toLowerCase().includes(q));
  }

  get shownProjectTeams(): Team[] {
    return this.projectTeams.filter(t => this.matchesTeamQuery(t.name, t.description));
  }

  get shownOtherTeams(): Team[] {
    return this.otherTeams.filter(t => this.matchesTeamQuery(t.name, t.description));
  }

  /** People: those already in the chat first, then everyone else (A–Z), filtered by the search. */
  get shownMembers(): TeamMember[] {
    const inChat = (m: TeamMember) => this.isInChat(m);
    return this.teamMembers
      .filter(m => this.matchesTeamQuery(m.name, m.role, ...(m.skills ?? [])))
      .sort((a, b) => Number(inChat(b)) - Number(inChat(a)) || a.name.localeCompare(b.name));
  }

  /** Timeline note icon: someone joined (user-plus) or left (user-minus). */
  eventIcon(m: AiMessage): string {
    const mode = m.metadata?.['mode'];
    if (mode) return mode === 'guided' ? 'list-checks' : 'message-circle';
    return (m.metadata?.['membership'] as { joined?: boolean } | undefined)?.joined === false ? 'user-minus' : 'user-plus';
  }

  get collaborators(): string[] {
    return this.activeConversation ? this.activeConversation.collaborators ?? [] : this.newChatCollaborators;
  }

  isCollaborator(name: string): boolean {
    return this.collaborators.includes(name);
  }

  /** Add or remove one person. Someone in through a team is removed from this chat only (the team stays). */
  toggleCollaborator(name: string): void {
    const member = this.teamMembers.find(m => m.name === name);
    const inChat = member ? this.isInChat(member) : this.isCollaborator(name);
    const viaTeam = !!member && this.activeTeams.some(t => t.memberIds.includes(member.id));
    let collaborators = this.collaborators.filter(n => n !== name);
    let excluded = this.excludedMembers.filter(n => n !== name);
    if (inChat) {
      if (viaTeam) excluded = [...excluded, name];
    } else if (!viaTeam) {
      collaborators = [...collaborators, name];
    }
    this.saveMembership(this.chatTeamIds, this.excludedTeamIds, excluded, collaborators);
    if (this.activeConversation) {
      this.conversations.addMembershipEvent(this.activeConversation.id, name, !inChat);
      this.shouldScroll = true;
    }
    this.voiceMessage = inChat ? `${name} was removed from this chat.` : `${name} can now see and contribute to this chat.`;
  }

  readonly isChatMode = isChatMode;
  readonly getArtifactIconName = getArtifactIconName;
  readonly getArtifactLabel = getArtifactLabel;
  readonly getArtifactShortLabel = getArtifactShortLabel;
  readonly userName = CURRENT_USER.firstName;

  /** Which prompt-bar popover is open (project, artifact picker, knowledge sources, refine). */
  openMenu: PromptMenu | null = null;

  // ── Agents (from the Agent Catalog): the selected agent runs on every message until removed ──
  readonly agentKinds = AGENT_KINDS;
  readonly phaseLabel = phaseLabel;
  readonly agentTracks = AGENT_TRACKS.map(t => ({ ...t, count: agentCount(t.id) })).filter(t => t.count);
  /** Agents in chat are hidden for now (FEATURES.agentCatalog): no picker, no chip, catalog links ignored. */
  readonly agentsEnabled: boolean = FEATURES.agentCatalog;
  selectedAgentId: string | null = null;
  agentQuery = '';
  agentTrack: AgentTrack = 'pe';

  get selectedAgent(): AgentIndexEntry | undefined { return getAgent(this.selectedAgentId); }

  /** Agents in the picker: the chosen track, or every track while searching. */
  get agentGroups(): { phase: AgentPhase; agents: AgentIndexEntry[] }[] {
    return groupByPhase(searchAgents(this.agentQuery, this.agentQuery.trim() ? 'all' : this.agentTrack));
  }

  /** What the selected agent drafts, if its output is a Product Studio document. */
  get agentDraftLabel(): string | null {
    const id = this.selectedAgentId ? AGENT_ARTIFACTS[this.selectedAgentId] : undefined;
    return id ? getArtifactLabel(id) : null;
  }

  selectAgent(name: string): void {
    this.selectedAgentId = this.selectedAgentId === name ? null : name;
    this.openMenu = null;
    const a = this.selectedAgent;
    this.voiceMessage = a ? `${a.name} runs on your next message${this.agentDraftLabel ? ' and drafts a ' + this.agentDraftLabel : ''}.` : '';
    this.focusPrompt();
  }

  clearAgent(): void {
    this.selectedAgentId = null;
    this.voiceMessage = '';
    this.focusPrompt();
  }
  /** Keyboard-highlighted option in the artifact picker. */
  artifactMenuIndex = 0;

  // ── Prompt refine ──
  isRefining = false;
  /** Text before the last refine, kept so the user can undo it. Cleared once they edit the prompt. */
  refineUndo: { previous: string; refined: string } | null = null;
  private readonly refiner = inject(PromptRefinerService);

  // ── Knowledge (from Product Memory) ──
  private readonly memory = inject(ProductMemoryService);
  readonly kindMeta = KNOWLEDGE_KIND_META;
  knowledgeQuery = '';
  knowledgeFilter: 'all' | KnowledgeKind = 'all';

  // ── Add context (Jira, Confluence, Azure DevOps, modules, knowledge base, files) ──
  private readonly sources = inject(ContextSourcesService);
  readonly contextSources = CONTEXT_SOURCES;
  readonly contextKindIcon = CONTEXT_KIND_ICON;
  contextView: ContextView = 'root';
  contextQuery = '';
  contextType = 'all';
  /** Non-memory context attached to the chat. */
  attachments: ContextAttachment[] = [];

  constructor(
    private mockData: PscMockDataService,
    private conversations: ConversationService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    // A tour just closed: if this screen has its own unseen tour (e.g. the preview opened mid-tour), start it next.
    effect(() => {
      if (this.tour.active()) return;
      untracked(() => this.queueTour());
    });
  }

  /** Artifact ids seen at the last route update — to spot a newly generated version. */
  private seenArtifactIds = new Set<string>();

  /** True once a prompt has been sent in the current conversation. */
  get conversationStarted(): boolean {
    return !!this.activeConversation || this.messages.length > 0;
  }

  /** The prompt bar docks to the bottom once the first AI response has completed (always, inside a project). */
  get docked(): boolean {
    return this.projectMode || this.messages.some(m => m.role !== 'user');
  }

  // ── Project workspace: a project's chats are their own space (project heading, chats + context panel) ──

  /** The project this screen is working in: the open chat's project, or the one picked for a new chat. */
  get workspaceProject(): Project | undefined {
    return this.activeConversation ? this.conversationProject : this.selectedProject;
  }

  get projectMode(): boolean {
    return !!this.workspaceProject;
  }

  /**
   * Left panel (chats, lifecycle, context). Docked beside the chat; while the canvas is open (or the panel is
   * hidden) it collapses to a slim rail, and opening it from there shows it over the chat.
   */
  projectPanelOpen = this.readPanelPref();
  /** Panel shown over the chat/canvas (from the rail or, on small screens, the header button). */
  panelOverlay = false;

  /** Projects have no left chat-history panel: chats are listed in the main sidebar. */
  get panelDocked(): boolean {
    return false;
  }

  get showProjectPanel(): boolean {
    return false;
  }

  /** Slim rail with the project's chats / lifecycle / context, whenever the panel isn't docked. */
  get showProjectRail(): boolean {
    return false; // no slim rail in projects: reopen chats from the header button
  }

  toggleProjectPanel(): void {
    if (this.panelOverlay) { this.panelOverlay = false; return; }
    this.projectPanelOpen = !this.projectPanelOpen;
    try { localStorage.setItem('psc.home.project-panel', String(this.projectPanelOpen)); } catch { /* ignore */ }
  }

  /** From the rail (or the small-screen header button): dock it back, or show it over the canvas / on a phone. */
  openProjectPanel(): void {
    if (this.canvasOpen || window.innerWidth < 900) this.panelOverlay = true;
    else {
      this.projectPanelOpen = true;
      try { localStorage.setItem('psc.home.project-panel', 'true'); } catch { /* ignore */ }
    }
  }

  // ── Project tabs: Chat · Context · Documents ──
  private storedTab: ProjectTab = 'chat';
  /** The open tab; falls back to Chat when the chosen tab has nothing left to show. */
  get projectTab(): ProjectTab {
    return this.projectTabs.some(t => t.id === this.storedTab) ? this.storedTab : 'chat';
  }
  set projectTab(tab: ProjectTab) {
    this.storedTab = tab;
  }

  get projectTabs(): { id: ProjectTab; label: string; icon: string; badge?: string }[] {
    // Only tabs with something in them: Context and Documents appear once they have items,
    // Chat once the chat has started or another tab is there to switch back from.
    const docs = this.projectDocuments.length;
    const tabs: { id: ProjectTab; label: string; icon: string; badge?: string }[] = [];
    // Context also holds Document search, so it's there whenever the server searches documents for chat.
    if (this.contextCount || this.retrieval) tabs.push({ id: 'context', label: 'Context', icon: 'layers', ...(this.contextCount ? { badge: String(this.contextCount) } : {}) });
    if (docs) tabs.push({ id: 'documents', label: 'Documents', icon: 'file-text', badge: String(docs) });
    if (tabs.length || this.conversationStarted) tabs.unshift({ id: 'chat', label: 'Chat', icon: 'message-square' });
    return tabs;
  }

  /** The tab bar shows once there's more than one tab to switch between. */
  get showProjectTabs(): boolean {
    return this.projectMode && this.projectTabs.length > 1;
  }

  setProjectTab(tab: ProjectTab): void {
    this.openMenu = null;
    this.projectTab = tab;
    if (tab === 'chat') this.focusPrompt(true);
  }

  /** Arrow keys move between tabs (WAI-ARIA tabs pattern). */
  onTabKeydown(e: KeyboardEvent, i: number): void {
    const n = this.projectTabs.length;
    const to = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    this.setProjectTab(this.projectTabs[to].id);
    setTimeout(() => document.getElementById(`pw-tab-${this.projectTabs[to].id}`)?.focus());
  }

  /** A tab other than Chat is showing (the conversation and composer are hidden, not destroyed). */
  get otherTabOpen(): boolean {
    return this.projectMode && this.projectTab !== 'chat';
  }

  /** Documents drafted in this project's chats — the latest version per chat and type, newest first. */
  get projectDocuments(): ProjectDocument[] {
    const latest = new Map<string, ProjectDocument>();
    for (const chat of this.workspaceChats) {
      for (const m of chat.messages) {
        for (const a of m.artifacts ?? []) latest.set(`${chat.id}:${a.type}`, { artifact: a, chat });
      }
    }
    return [...latest.values()].sort((x, y) => y.artifact.updatedAt.localeCompare(x.artifact.updatedAt));
  }

  /** Open a document on the canvas, inside the chat it came from. */
  openDocument(d: ProjectDocument): void {
    this.projectTab = 'chat';
    this.router.navigate(['/psc', 'home', d.chat.artifactId, d.chat.id], { queryParams: { artifact: d.artifact.id } });
  }

  // ── Chat history (left panel): search, grouping, rename, delete ──
  chatQuery = '';
  renamingChatId: string | null = null;
  renameDraft = '';
  confirmDeleteChatId: string | null = null;

  /** The project's chats filtered by the search box, grouped by when they were last active. */
  get chatGroups(): { label: string; chats: Conversation[] }[] {
    const q = this.chatQuery.trim().toLowerCase();
    const list = q ? this.workspaceChats.filter(c => c.title.toLowerCase().includes(q) || c.messages.some(m => m.content.toLowerCase().includes(q))) : this.workspaceChats;
    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    const today = startOfToday.getTime();
    const week = today - 6 * 86_400_000;
    const groups = [
      { label: 'Today', chats: [] as Conversation[] },
      { label: 'Previous 7 days', chats: [] as Conversation[] },
      { label: 'Older', chats: [] as Conversation[] }
    ];
    for (const c of list) {
      const t = new Date(c.updatedAt).getTime();
      groups[t >= today ? 0 : t >= week ? 1 : 2].chats.push(c);
    }
    return groups.filter(g => g.chats.length);
  }

  startRenameChat(c: Conversation, e?: Event): void {
    e?.stopPropagation();
    this.confirmDeleteChatId = null;
    this.renamingChatId = c.id;
    this.renameDraft = c.title;
    setTimeout(() => {
      const input = document.getElementById(`pp-rename-${c.id}`) as HTMLInputElement | null;
      input?.focus();
      input?.select();
    });
  }

  commitRenameChat(): void {
    if (this.renamingChatId && this.renameDraft.trim()) this.conversations.renameConversation(this.renamingChatId, this.renameDraft);
    this.renamingChatId = null;
  }

  askDeleteChat(c: Conversation, e?: Event): void {
    e?.stopPropagation();
    this.renamingChatId = null;
    this.confirmDeleteChatId = c.id;
  }

  /** Delete a chat; if it's the open one, land on a new chat in the same project. */
  deleteChat(c: Conversation, e?: Event): void {
    e?.stopPropagation();
    const projectId = c.projectId;
    const wasOpen = c.id === this.activeConversation?.id;
    this.confirmDeleteChatId = null;
    this.conversations.deleteConversation(c.id);
    if (wasOpen) this.router.navigate(['/psc', 'home'], { queryParams: { project: projectId ?? null } });
  }

  cancelChatEdit(): void {
    this.renamingChatId = null;
    this.confirmDeleteChatId = null;
  }

  /** On small screens (and over the canvas) the panel is a drawer: close it after picking a chat. */
  private closePanelOnSmallScreens(): void {
    this.panelOverlay = false;
    if (window.innerWidth < 900) this.projectPanelOpen = false;
  }

  // ── Lifecycle (PDLC) of the workspace project: phase, exit gate, deliverables, evaluation ──
  private readonly lifecycles = inject(ProjectLifecycleService);
  /** Shown under the panel's lifecycle after signing off a phase. */
  lifecycleNote = '';

  get workspaceLifecycle(): ProjectLifecycle | undefined {
    return this.lifecycles.get(this.workspaceProject?.id);
  }

  get lifecyclePhase(): PdlcPhase | undefined {
    const lc = this.workspaceLifecycle;
    return lc ? pdlcPhase(lc.current) : undefined;
  }

  /** Phases in scope with their state, for the panel's track. */
  get lifecycleTrack(): { id: PdlcPhaseId; label: string; icon: string; state: 'done' | 'current' | 'next' }[] {
    const lc = this.workspaceLifecycle;
    if (!lc) return [];
    return PDLC_PHASES.filter(p => lc.phases.includes(p.id)).map(p => ({
      id: p.id, label: p.label, icon: p.icon,
      state: p.id === lc.current ? 'current' : lc.completed.includes(p.id) ? 'done' : 'next'
    }));
  }

  get nextPhase(): PdlcPhase | undefined {
    const lc = this.workspaceLifecycle;
    const next = lc?.phases[lc.phases.indexOf(lc.current) + 1];
    return next ? pdlcPhase(next) : undefined;
  }

  get lifecycleIndex(): number {
    const lc = this.workspaceLifecycle;
    return lc ? lc.phases.indexOf(lc.current) + 1 : 0;
  }

  targetFor(id: PdlcPhaseId): string | undefined {
    return this.workspaceLifecycle?.targets[id];
  }

  /** Sign off the current phase's exit gate and move on; the chat's lifecycle context follows. */
  advancePhase(): void {
    const p = this.workspaceProject;
    if (!p) return;
    const from = this.lifecyclePhase?.label;
    const next = this.lifecycles.advance(p.id);
    if (!next) return;
    this.lifecycleNote = `${from} signed off — now in ${pdlcPhase(next).label}.`;
    this.refreshLifecycleContext();
  }

  /** After Evaluate: iterate — go back to a phase and run the loop again. */
  restartFrom(id: PdlcPhaseId): void {
    const p = this.workspaceProject;
    if (!p) return;
    this.lifecycles.setCurrent(p.id, id);
    this.lifecycleNote = `New iteration — back to ${pdlcPhase(id).label}.`;
    this.refreshLifecycleContext();
  }

  /** Swap the chat's lifecycle/evaluation items for the project's current ones. */
  private refreshLifecycleContext(): void {
    const p = this.workspaceProject;
    if (!p) return;
    const fresh = this.sources.lifecycleItems(p.id);
    const had = this.attachments.some(a => a.kind === 'pdlc' && a.projectId === p.id);
    if (!had) return; // only refresh lifecycle context the chat already has; never add it by default
    this.attachments = [...this.attachments.filter(a => !(a.kind === 'pdlc' && a.projectId === p.id)), ...fresh];
    this.contextChanged();
  }

  /** Start a phase deliverable (PRD, epics, outcome review…) as a new chat in the project. */
  startDeliverable(d: PdlcDeliverable): void {
    const p = this.workspaceProject;
    if (!p || !d.artifactId) return;
    const starter = { artifactId: d.artifactId, prompt: (d.prompt ?? `Create ${d.label} for {project}.`).replace(/\{project\}/g, p.name) };
    this.closePanelOnSmallScreens();
    if (this.activeConversation) {
      this.router.navigate(['/psc', 'home', d.artifactId], { queryParams: { project: p.id } }).then(() => this.useStarter(starter));
    } else {
      this.useStarter(starter);
    }
  }

  private readPanelPref(): boolean {
    if (typeof window !== 'undefined' && window.innerWidth < 900) return false;
    try { return localStorage.getItem('psc.home.project-panel') !== 'false'; } catch { return true; }
  }

  /** Every chat in the workspace project, newest first. */
  get workspaceChats(): Conversation[] {
    const id = this.workspaceProject?.id;
    return id ? this.allChats.filter(c => c.projectId === id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : [];
  }

  openWorkspaceChat(c: Conversation): void {
    if (this.renamingChatId === c.id) return;
    this.closePanelOnSmallScreens();
    this.projectTab = 'chat';
    this.openChat(c);
  }

  /** The Home landing shows projects only; the prompt bar appears inside a project (or an older chat). */
  get showComposer(): boolean {
    return this.projectMode || this.conversationStarted;
  }

  useStarter(s: { artifactId: string; prompt: string }): void {
    this.projectTab = 'chat';
    this.onArtifactChange(s.artifactId);
    this.promptText = s.prompt;
    this.refineUndo = null;
    this.focusPrompt(true);
  }

  // ── File a general chat into a project ──
  private readonly organizer = inject(ChatOrganizerService);

  get moveTargets(): { id: string; name: string; index: number }[] {
    return this.activeConversation ? this.organizer.targets(this.activeConversation) : [];
  }

  moveActiveChat(projectId: string): void {
    this.openMenu = null;
    if (this.activeConversation) this.organizer.move(this.activeConversation.id, projectId);
  }

  /** Back to the general Home (no project). */
  leaveProject(): void {
    this.router.navigate(['/psc', 'home']);
  }

  /** Context changed while a chat is open → keep it with that chat. */
  private contextChanged(): void {
    if (this.activeConversation) this.conversations.updateContext(this.activeConversation.id, this.selectedContextIds, this.attachments);
  }

  /** The canvas is open when the URL carries ?artifact=<id> for an artifact in this conversation. */
  get canvasOpen(): boolean {
    return !!this.activeConversation && !!this.canvas.artifact();
  }

  get greeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }

  get selectedArtifactLabel(): string {
    return getArtifactLabel(this.selectedArtifact);
  }

  ngOnInit(): void {
    this.conversations.conversations$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(list => {
      const counts: Record<string, number> = {};
      const active: Record<string, string> = {};
      for (const c of list) {
        if (!c.projectId) continue;
        counts[c.projectId] = (counts[c.projectId] ?? 0) + 1;
        if (!active[c.projectId] || c.updatedAt > active[c.projectId]) active[c.projectId] = c.updatedAt;
      }
      this.chatCounts = counts;
      this.lastChatAt = active;
      this.allChats = list;
    });

    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(
        switchMap(([params, query]) => {
          const artifactId = params.get('artifact');
          const conversationId = params.get('conversationId');
          const openArtifactId = query.get('artifact');
          const projectId = query.get('project');
          const kickoff = query.get('kickoff') === '1';
          const guided = query.get('guided') === '1';
          const contextId = query.get('context');
          const agentId = query.get('agent');
          const prompt = query.get('prompt');
          if (!conversationId) {
            return of<RouteState>({ artifactId, conversationId: null, openArtifactId: null, projectId, kickoff, guided, contextId, agentId, prompt, pending: false });
          }
          return combineLatest([
            this.conversations.watchConversation(conversationId),
            this.conversations.isPending$(conversationId)
          ]).pipe(
            map(([conversation, pending]): RouteState => ({ artifactId, conversationId, openArtifactId, projectId: null, kickoff: false, contextId: null, conversation, pending }))
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(state => { this.applyRouteState(state); this.queueTour(); });
  }

  ngOnDestroy(): void {
    window.clearTimeout(this.tourTimer);
    window.clearTimeout(this.feedbackTimer);
    this.canvas.close();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.messageList) {
      const el = this.messageList.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScroll = false;
    }
  }


  // ── Prompt-bar popovers ──
  toggleMenu(menu: PromptMenu, event?: Event): void {
    event?.stopPropagation();
    this.openMenu = this.openMenu === menu ? null : menu;
    if (this.openMenu === 'team') {
      this.teamQuery = '';
      if (this.showTeamSearch) setTimeout(() => this.homeRoot?.nativeElement.querySelector<HTMLInputElement>('#team-search')?.focus());
    }
    if (this.openMenu === 'context') {
      this.contextView = 'root';
      this.knowledgeQuery = '';
      this.knowledgeFilter = 'all';
    }
    if (this.openMenu === 'agents') {
      this.agentQuery = '';
      if (this.selectedAgent) this.agentTrack = this.selectedAgent.track;
      setTimeout(() => this.homeRoot?.nativeElement.querySelector<HTMLInputElement>('#agent-search')?.focus());
    }
    if (this.openMenu === 'context' || this.openMenu === 'project' || this.openMenu === 'team' || this.openMenu === 'agents') this.placePopover(menu === 'context' && this.panelContextMenu ? '.psc-pp-context-anchor' : '.psc-prompt-composer');
    if (this.openMenu === 'artifact') {
      this.artifactMenuIndex = Math.max(0, this.menuEntries.findIndex(e => this.isEntrySelected(e)));
      setTimeout(() => this.focusArtifactOption());
    }
  }

  /** Tall popovers (project, knowledge) open toward whichever side of the composer has room, capped to fit. */
  popoverUp = false;
  popoverMaxHeight: number | null = null;
  /** Position of the context menu when opened from the project panel (fixed, so the panel's scroll can't clip it). */
  panelPopoverStyle: Record<string, string> | null = null;

  /** The context menu is opened from the project's Context tab (otherwise from the prompt bar's Add Context). */
  get panelContextMenu(): boolean {
    return this.projectMode && this.projectTab === 'context';
  }

  /** Keep the Context tab's menu attached to "Add" while the tab scrolls. */
  onPanelScroll(): void {
    if (this.openMenu === 'context' && this.panelContextMenu) this.placePopover('.psc-pp-context-anchor');
  }

  private placePopover(anchor = '.psc-prompt-composer'): void {
    const el = this.homeRoot?.nativeElement.querySelector<HTMLElement>(anchor);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 16;
    const below = window.innerHeight - r.bottom - gap;
    const above = r.top - gap;
    const inPanel = anchor !== '.psc-prompt-composer';
    if (inPanel) {
      // In the project's Context tab: a fixed popover under "Add" (or above it when there's no room), panel-wide, always on screen.
      const panel = el.closest<HTMLElement>('.psc-pw-tabpanel')?.getBoundingClientRect();
      const left = (panel?.left ?? r.left) + 8;
      const width = Math.min(380, (panel?.width ?? 300) - 16, window.innerWidth - left - 8);
      const up = below < 300 && above > below;
      this.popoverUp = false;
      this.popoverMaxHeight = Math.max(200, Math.min(480, up ? above : below));
      // A transformed ancestor (the page's entry animation) becomes the containing block of position: fixed.
      const root = this.homeRoot?.nativeElement as HTMLElement | undefined;
      const box = root && getComputedStyle(root).transform !== 'none' ? root.getBoundingClientRect() : { left: 0, top: 0, bottom: window.innerHeight };
      this.panelPopoverStyle = up
        ? { left: `${left - box.left}px`, width: `${width}px`, top: 'auto', bottom: `${box.bottom - r.top + 6}px` }
        : { left: `${left - box.left}px`, width: `${width}px`, top: `${r.bottom + 6 - box.top}px`, bottom: 'auto' };
      return;
    }
    this.popoverUp = this.docked || (below < 360 && above > below);
    this.popoverMaxHeight = Math.max(220, Math.min(480, this.popoverUp ? above : below));
  }

  get canRefine(): boolean {
    return !!this.promptText.trim() && !this.isRefining && !this.isTyping;
  }

  /** Rewrites the prompt text using the selected artifact + knowledge sources as context. */
  refinePrompt(): void {
    const text = this.promptText.trim();
    if (!text || this.isRefining) return;
    const contextNames = this.contextLabels;
    const previous = this.promptText;
    this.openMenu = null;
    this.isRefining = true;
    this.refiner
      .refine(text, 'improve', { artifactId: this.selectedArtifact, contextNames, projectId: this.activeConversation?.projectId ?? this.selectedProjectId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: refined => {
          this.promptText = refined;
          this.refineUndo = { previous, refined };
          this.isRefining = false;
          this.focusPrompt(true);
        },
        error: (err: unknown) => {
          this.isRefining = false;
          this.voiceMessage = `Couldn’t refine the prompt. ${err instanceof Error ? err.message : 'Please try again.'}`;
        }
      });
  }

  undoRefine(): void {
    if (!this.refineUndo) return;
    this.promptText = this.refineUndo.previous;
    this.refineUndo = null;
    this.focusPrompt(true);
  }

  /** Any manual edit after a refine makes the undo point stale. */
  onPromptChange(value: string): void {
    this.promptText = value;
    if (this.refineUndo && value !== this.refineUndo.refined) this.refineUndo = null;
    this.autoResizePrompt();
  }

  /** Grows the prompt textarea with its content (capped in CSS via max-height), shrinks back when cleared. */
  autoResizePrompt(): void {
    setTimeout(() => {
      const el = this.promptInput?.nativeElement;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    });
  }

  private focusMenuItem(prefix: string, index: number): void {
    this.homeRoot?.nativeElement.querySelector<HTMLElement>(`#${prefix}-${index}`)?.focus();
  }

  closeMenus(): void {
    this.openMenu = null;
  }

  selectArtifact(id: string): void {
    // Chat only or a single document: leaves any golden workflow.
    if (this.selectedWorkflowId) {
      this.selectedWorkflowId = null;
      if (this.activeConversation) this.conversations.setWorkflow(this.activeConversation.id, null);
    }
    this.onArtifactChange(id);
    this.openMenu = null;
    this.focusPrompt();
  }

  onArtifactMenuKeydown(event: KeyboardEvent): void {
    const last = this.menuEntries.length - 1;
    const keys: Record<string, () => void> = {
      ArrowDown: () => (this.artifactMenuIndex = this.artifactMenuIndex >= last ? 0 : this.artifactMenuIndex + 1),
      ArrowUp: () => (this.artifactMenuIndex = this.artifactMenuIndex <= 0 ? last : this.artifactMenuIndex - 1),
      Home: () => (this.artifactMenuIndex = 0),
      End: () => (this.artifactMenuIndex = last),
      Enter: () => this.selectEntry(this.menuEntries[this.artifactMenuIndex]),
      ' ': () => this.selectEntry(this.menuEntries[this.artifactMenuIndex])
    };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
    this.focusArtifactOption();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.openMenu = null;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    // Inside a context source, Esc steps back to the source list first.
    if (this.openMenu === 'context' && this.contextView !== 'root') {
      this.contextBack();
      return;
    }
    if (this.openMenu) {
      this.openMenu = null;
      this.focusPrompt();
      return;
    }
    if (this.panelOverlay) this.panelOverlay = false;
  }

  private focusArtifactOption(): void {
    this.focusMenuItem('artifact-option', this.artifactMenuIndex);
  }

  /** Selecting an artifact on a new prompt reflects it in the URL: /psc/home/<artifact> (keeps ?project). */
  onArtifactChange(id: string): void {
    this.selectedArtifact = id;
    if (!this.activeConversation) {
      // Plain chat lives at /psc/home; a document type is reflected as /psc/home/<artifact>.
      this.router.navigate(['/psc', 'home', ...(isChatMode(id) ? [] : [id])], { replaceUrl: true, queryParamsHandling: 'merge' });
    }
  }

  // ── Projects ↔ chats ──
  readonly projectGradient = projectGradient;
  readonly initials = initials;
  /** Number of chats per project id. */
  chatCounts: Record<string, number> = {};
  private allChats: Conversation[] = [];

  /** All projects, most recently updated first. */
  get projects(): Project[] {
    return [...this.mockData.projects].sort((x, y) => y.updatedAt.localeCompare(x.updatedAt));
  }

  get totalProjects(): number {
    return this.mockData.projects.length;
  }

  // ── Home landing: a searchable project grid, most recently active first ──
  /** Latest chat activity per project (ISO). */
  private lastChatAt: Record<string, string> = {};
  landingQuery = '';

  /** Search appears once there are more than 10 projects. */
  get showProjectSearch(): boolean {
    return this.landingSource.length > 10;
  }


  /** Last activity: the newest of the project's own update and its chats. */
  lastActive(p: Project): string {
    const chat = this.lastChatAt[p.id];
    return chat && chat > p.updatedAt ? chat : p.updatedAt;
  }

  /** Projects the landing shows. */
  private get landingSource(): Project[] {
    return this.mockData.projects;
  }

  get hasProjects(): boolean {
    return this.landingSource.length > 0;
  }

  get landingProjects(): Project[] {
    const q = this.landingQuery.trim().toLowerCase();
    const list = this.landingSource.filter(p =>
      (!q || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q))));
    return list.sort((a, b) => this.lastActive(b).localeCompare(this.lastActive(a)));
  }

  /** Landing shows six cards (New project + the 5 most recent projects); "View all" expands the rest in place. */
  readonly landingLimit = 5;
  landingShowAll = false;

  get visibleLandingProjects(): Project[] {
    const list = this.landingProjects;
    return this.landingShowAll || this.landingQuery.trim() ? list : list.slice(0, this.landingLimit);
  }

  get landingHiddenCount(): number {
    return this.landingQuery.trim() ? 0 : Math.max(0, this.landingProjects.length - this.landingLimit);
  }

  /** Lifecycle phase shown on a landing card (same as the Projects page). */
  projectPhase(p: Project): string | null {
    const lc = this.lifecycles.get(p.id);
    return lc ? pdlcPhase(lc.current).label : null;
  }

  clearLandingFilters(): void {
    this.landingQuery = '';
  }

  /** "/" jumps to the project search on the Home landing. */
  @HostListener('document:keydown', ['$event'])
  onSlash(e: KeyboardEvent): void {
    if (e.key !== '/' || this.projectMode || this.conversationStarted || !this.showProjectSearch) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    this.homeRoot?.nativeElement.querySelector<HTMLInputElement>('#landing-search')?.focus();
  }

  get selectedProject(): Project | undefined {
    return this.mockData.findProject(this.selectedProjectId);
  }

  /** Project of the open conversation (shown in the chat header). */
  get conversationProject(): Project | undefined {
    return this.mockData.findProject(this.activeConversation?.projectId);
  }



  /** Project the knowledge picker is scoped to (the open chat's project, or the one selected for a new chat). */
  private get knowledgeProjectId(): string | null {
    return this.activeConversation ? this.activeConversation.projectId ?? null : this.selectedProjectId;
  }

  /** Product Memory items currently grounding the chat. */
  get selectedKnowledge(): KnowledgeRef[] {
    return this.memory.resolve(this.selectedContextIds);
  }

  /** Type filter chips with counts (respecting the search). */
  get knowledgeFilters(): { id: 'all' | KnowledgeKind; label: string; count: number }[] {
    const list = this.searchKnowledge();
    const kinds: KnowledgeKind[] = ['decision', 'insight', 'context', 'meeting', 'source'];
    return [
      { id: 'all' as const, label: 'All', count: list.length },
      ...kinds.map(k => ({ id: k, label: KNOWLEDGE_KIND_META[k].plural, count: list.filter(i => i.kind === k).length })).filter(f => f.count)
    ];
  }

  /** Picker groups: this project's memory first (pinned, then newest), then everything else. */
  get knowledgeGroups(): { label: string; items: KnowledgeRef[] }[] {
    const pid = this.knowledgeProjectId;
    const list = this.searchKnowledge().filter(k => this.knowledgeFilter === 'all' || k.kind === this.knowledgeFilter);
    const rank = (a: KnowledgeRef, b: KnowledgeRef) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt);
    if (!pid) return list.length ? [{ label: 'All product memory', items: [...list].sort(rank) }] : [];
    const mine = list.filter(k => k.projectId === pid).sort(rank);
    const others = list.filter(k => k.projectId !== pid).sort(rank);
    return [
      ...(mine.length ? [{ label: `This project · ${this.mockData.findProject(pid)?.name ?? ''}`, items: mine }] : []),
      ...(others.length ? [{ label: 'Other projects', items: others }] : [])
    ];
  }

  get hasProjectKnowledge(): boolean {
    return this.memory.defaultsFor(this.knowledgeProjectId).length > 0;
  }

  isProjectSource(item: KnowledgeRef): boolean {
    const pid = this.knowledgeProjectId;
    return !!pid && item.projectId === pid;
  }

  /** Select every usable item from the chat's project. */
  useProjectKnowledge(): void {
    this.selectedContextIds = [...new Set([...this.selectedContextIds, ...this.memory.defaultsFor(this.knowledgeProjectId)])];
    this.contextChanged();
  }

  clearKnowledge(): void {
    this.selectedContextIds = [];
    this.contextChanged();
  }

  memoryLabel(k: KnowledgeRef): string {
    return this.memory.label(k);
  }

  /** Link to the item on the Product Memory page (highlighted there). */
  memoryLink(k: KnowledgeRef): { focus: string } {
    return { focus: k.id };
  }

  // ── Add context ──

  /** Everything grounding the chat, as labels for the AI (memory + attachments). */
  get contextLabels(): string[] {
    return [...this.selectedKnowledge.map(k => this.memory.label(k)), ...this.attachments.map(a => this.sources.label(a))];
  }

  get contextCount(): number {
    return this.selectedKnowledge.length + this.attachments.length;
  }

  /** Root screen of the popover, grouped like the reference: Integrations / Product / Upload. */
  get contextGroups(): { label: string; items: ContextSourceMeta[] }[] {
    return ['Integrations', 'Product', 'Upload'].map(label => ({ label, items: this.contextSources.filter(s => s.group === label) }));
  }

  get contextMeta(): ContextSourceMeta | undefined {
    return this.contextSources.find(s => s.id === this.contextView);
  }

  /** How many items of a source are attached (badge on the root list). */
  contextSelectedCount(id: ContextSourceMeta['id']): number {
    return id === 'kb' ? this.selectedKnowledge.length : this.attachments.filter(a => a.kind === id).length;
  }

  isSourceConnected(meta: ContextSourceMeta): boolean {
    return this.sources.isConnected(meta);
  }

  openContextSource(meta: ContextSourceMeta, event?: Event): void {
    event?.stopPropagation();
    if (meta.id === 'file') {
      this.pickFiles();
      return;
    }
    this.contextView = meta.id;
    this.contextQuery = '';
    this.contextType = 'all';
    this.knowledgeQuery = '';
    this.knowledgeFilter = 'all';
    setTimeout(() => this.homeRoot?.nativeElement.querySelector<HTMLInputElement>('#context-menu input[type=search]')?.focus());
  }

  contextBack(event?: Event): void {
    event?.stopPropagation();
    this.contextView = 'root';
    setTimeout(() => this.homeRoot?.nativeElement.querySelector<HTMLElement>('#context-menu .psc-ctx-source')?.focus());
  }

  /** Items of the open source, filtered by search and sub-type; this project's first. */
  get contextItems(): { label: string; items: ContextAttachment[] }[] {
    const kind = this.contextView;
    if (kind === 'root' || kind === 'kb' || kind === 'file') return [];
    const q = this.contextQuery.trim().toLowerCase();
    const pid = this.knowledgeProjectId;
    const list = this.sources.list(kind, pid).filter(a =>
      (this.contextType === 'all' || a.type === this.contextType) &&
      (!q || `${a.ref ?? ''} ${a.title} ${a.detail} ${this.sources.projectName(a.projectId)}`.toLowerCase().includes(q)));
    if (!pid) return list.length ? [{ label: 'All projects', items: list }] : [];
    const mine = list.filter(a => a.projectId === pid), others = list.filter(a => a.projectId !== pid);
    return [
      ...(mine.length ? [{ label: `This project · ${this.sources.projectName(pid)}`, items: mine }] : []),
      ...(others.length ? [{ label: 'Other projects', items: others }] : [])
    ];
  }

  /** Sub-type chips (Epic / Story / Bug…) with counts. */
  get contextTypes(): { id: string; count: number }[] {
    const kind = this.contextView;
    if (kind === 'root' || kind === 'kb' || kind === 'file') return [];
    const all = this.sources.list(kind, null);
    const types = [...new Set(all.map(a => a.type).filter((t): t is string => !!t))];
    return types.length > 1 ? [{ id: 'all', count: all.length }, ...types.map(t => ({ id: t, count: all.filter(a => a.type === t).length }))] : [];
  }

  projectNameOf(id?: string): string {
    return this.sources.projectName(id);
  }

  isAttached(id: string): boolean {
    return this.attachments.some(a => a.id === id);
  }

  toggleAttachment(a: ContextAttachment, checked: boolean): void {
    this.attachments = checked ? [...this.attachments.filter(x => x.id !== a.id), a] : this.attachments.filter(x => x.id !== a.id);
    this.contextChanged();
  }

  removeAttachment(id: string): void {
    this.attachments = this.attachments.filter(a => a.id !== id);
    this.contextChanged();
  }

  clearAllContext(): void {
    this.selectedContextIds = [];
    this.attachments = [];
    this.contextChanged();
  }

  pickFiles(event?: Event): void {
    event?.stopPropagation();
    this.fileInput?.nativeElement.click();
  }

  /** Local files → attachments (names and sizes only; nothing is uploaded anywhere). */
  onFilesPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const picked = input.files ? this.sources.fromFiles(input.files, this.knowledgeProjectId) : [];
    input.value = '';
    if (!picked.length) return;
    const fresh = picked.filter(f => !this.isAttached(f.id));
    this.attachments = [...this.attachments, ...fresh];
    this.contextChanged();
    this.openMenu = null;
    this.voiceMessage = fresh.length ? `Attached ${fresh.length === 1 ? fresh[0].title : fresh.length + ' files'} as context.` : 'Already attached.';
  }

  /** Chips under the prompt: every context item, removable. */
  get groundedChips(): { id: string; title: string; tip: string; icon: string; color?: string; memory: boolean }[] {
    return [
      ...this.selectedKnowledge.map(k => ({ id: k.id, title: k.title, tip: this.memory.label(k), icon: this.kindMeta[k.kind].icon, color: this.kindMeta[k.kind].color, memory: true })),
      ...this.attachments.map(a => ({ id: a.id, title: a.ref ? `${a.ref} ${a.title}` : a.title, tip: this.sources.label(a), icon: this.contextKindIcon[a.kind], memory: false }))
    ];
  }

  removeChip(c: { id: string; memory: boolean }): void {
    c.memory ? this.toggleContext(c.id, false) : this.removeAttachment(c.id);
  }

  private searchKnowledge(): KnowledgeRef[] {
    const q = this.knowledgeQuery.trim().toLowerCase();
    return this.memory.knowledge().filter(k => !q || `${k.title} ${k.detail} ${k.project}`.toLowerCase().includes(q));
  }

  get promptPlaceholder(): string {
    const p = this.selectedProject;
    if (this.openQuestion) return 'Type your answer, or ask me anything…';
    if (isChatMode(this.selectedArtifact)) {
      return p ? `Ask anything about ${p.name}…` : 'Ask anything, or describe an idea you’re working on…';
    }
    const doc = getArtifactShortLabel(this.selectedArtifact);
    return p ? `What should the ${doc} for ${p.name} cover?` : `Describe what the ${doc} should cover…`;
  }

  /** Scope the new chat to a project (or clear it). Reflected in the URL as ?project=<id>. */
  selectProject(id: string | null): void {
    this.openMenu = null;
    if (!id) return; // every chat belongs to a project
    if (this.activeConversation) {
      // An older chat without a project: file it under the one picked, then send what was typed.
      if (!this.activeConversation.projectId) {
        this.organizer.move(this.activeConversation.id, id);
        if (this.sendAfterProject) setTimeout(() => this.sendPrompt());
      }
      return;
    }
    if (this.sendAfterProject) this.carryContext = { contextIds: [...this.selectedContextIds], attachments: [...this.attachments] };
    this.router.navigate([], { relativeTo: this.route, queryParams: { project: id }, queryParamsHandling: 'merge', replaceUrl: true });
    this.focusPrompt(true);
  }

  openChat(c: Conversation): void {
    this.router.navigate(['/psc', 'home', c.artifactId, c.id]);
  }

  /** Open a project's workspace: its chat history on the left, a new chat ready on the right. */
  openProject(p: Project): void {
    this.sendAfterProject = false;
    this.router.navigate(['/psc', 'home'], { queryParams: { project: p.id } });
  }

  /** Opens the New Project form on the Projects page. */
  newProject(): void {
    this.router.navigate(['/psc', 'projects'], { queryParams: { new: 1 } });
  }

  /** The draft's chip in the chat toggles the preview: open it, or close it if it's already open. */
  openArtifact(artifact: Artifact): void {
    if (this.isArtifactOpen(artifact)) { this.canvas.guard(() => this.closeArtifact()); return; }
    this.router.navigate([], { relativeTo: this.route, queryParams: { artifact: artifact.id } });
  }

  closeArtifact(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { artifact: null } });
  }

  isArtifactOpen(artifact: Artifact): boolean {
    return this.canvas.artifact()?.id === artifact.id;
  }

  // ── Resizable chat panel (canvas mode) ──
  /** Chat share of the width while the preview is open: 40% chat · 60% preview by default (drag to adjust, 25–60%). */
  chatPct = 40;

  private setChatPct(pct: number): void {
    this.chatPct = Math.min(60, Math.max(25, Math.round(pct * 10) / 10));
  }

  startResize(event: MouseEvent): void {
    event.preventDefault();
    this.dragStart = { x: event.clientX, width: this.chatPct };
    this.isResizing = true;
  }

  @HostListener('document:mousemove', ['$event'])
  onResize(event: MouseEvent): void {
    if (!this.dragStart) return;
    const total = this.homeRoot?.nativeElement.getBoundingClientRect().width || window.innerWidth;
    this.setChatPct(this.dragStart.width + ((event.clientX - this.dragStart.x) / total) * 100);
  }

  @HostListener('document:mouseup')
  endResize(): void {
    if (!this.dragStart) return;
    this.dragStart = null;
    this.isResizing = false;
  }

  /** Keyboard resize for the drag handle (←/→). */
  nudgeChatWidth(delta: number): void {
    this.setChatPct(this.chatPct + delta);
  }

  toggleContext(id: string, checked: boolean): void {
    this.selectedContextIds = checked
      ? [...this.selectedContextIds.filter(item => item !== id), id]
      : this.selectedContextIds.filter(item => item !== id);
    this.contextChanged();
  }

  startVoiceInput(): void {
    const speechWindow = window as any;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.voiceMessage = 'Voice input is not supported in this browser.';
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onstart = () => { this.isListening = true; this.voiceMessage = ''; };
    recognition.onresult = (event: any) => {
      this.promptText = `${this.promptText}${this.promptText ? ' ' : ''}${event.results[0][0].transcript}`;
      this.refineUndo = null;
      this.autoResizePrompt();
    };
    recognition.onerror = () => { this.voiceMessage = 'Voice capture ended. You can continue typing.'; };
    recognition.onend = () => { this.isListening = false; };
    recognition.start();
  }


  // ── Human in the loop: clarifying questions before a draft ──
  readonly clarifyOf = clarifyOf;
  /** message id → question id → picked answers (until submitted). */
  private clarifyPicks: Record<string, Record<string, string[]>> = {};
  /** message id → question id → typed "Other" answer. */
  private clarifyOther: Record<string, Record<string, string>> = {};
  private otherOpen = new Set<string>();

  isPicked(msgId: string, qId: string, option: string): boolean {
    return !!this.clarifyPicks[msgId]?.[qId]?.includes(option);
  }

  togglePick(msgId: string, q: ClarifyQuestion, option: string): void {
    const picks = (this.clarifyPicks[msgId] ??= {});
    const current = picks[q.id] ?? [];
    picks[q.id] = current.includes(option)
      ? current.filter(o => o !== option)
      : q.multi ? [...current, option] : [option];
  }

  isOtherOpen(msgId: string, qId: string): boolean {
    return this.otherOpen.has(`${msgId}:${qId}`);
  }

  toggleOther(msgId: string, qId: string): void {
    const key = `${msgId}:${qId}`;
    if (this.otherOpen.has(key)) {
      this.otherOpen.delete(key);
      if (this.clarifyOther[msgId]) delete this.clarifyOther[msgId][qId];
    } else {
      this.otherOpen.add(key);
      setTimeout(() => this.homeRoot?.nativeElement.querySelector<HTMLInputElement>('.psc-clarify-input:last-of-type')?.focus());
    }
  }

  otherText(msgId: string, qId: string): string {
    return this.clarifyOther[msgId]?.[qId] ?? '';
  }

  setOther(msgId: string, qId: string, text: string): void {
    (this.clarifyOther[msgId] ??= {})[qId] = text;
  }

  private clarifyAnswers(msgId: string, c: ClarifyRequest): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const q of c.questions) {
      const picked = [...(this.clarifyPicks[msgId]?.[q.id] ?? [])];
      const other = this.otherText(msgId, q.id).trim();
      if (other) picked.push(other);
      if (picked.length) out[q.id] = picked;
    }
    return out;
  }

  answeredCount(msgId: string, c: ClarifyRequest): number {
    return Object.keys(this.clarifyAnswers(msgId, c)).length;
  }

  clarifyLines(c: ClarifyRequest): string[] {
    return clarifySummary(c).map(l => l.replace(/^• /, ''));
  }

  /** Generate the draft from the answers (or skip the questions and use defaults). */
  submitClarify(message: AiMessage, skip = false): void {
    const c = clarifyOf(message);
    const conv = this.activeConversation;
    if (!c || !conv || this.isTyping) return;
    const lc = this.workspaceLifecycle;
    const lifecycle = lc && this.attachments.some(a => a.kind === 'pdlc') ? this.lifecycles.summary(lc) : undefined;
    if (this.selectedArtifact !== c.artifactId) this.selectedArtifact = c.artifactId;
    const answers = skip ? null : this.clarifyAnswers(message.id, c);
    this.conversations.answerClarify(conv.id, message.id, answers && Object.keys(answers).length ? answers : null, {
      artifactId: c.artifactId,
      contextNames: this.contextLabels,
      lifecycle,
      workflowNote: this.workflowNote(),
      sharedWith: this.sharedWith
    });
    delete this.clarifyPicks[message.id];
    delete this.clarifyOther[message.id];
    this.shouldScroll = true;
  }

  // ── Guided mode: the AI asks one question at a time to learn the project ──
  readonly interviewOf = interviewOf;
  readonly nextStepsOf = nextStepsOf;
  /** message id → options picked on a multi-answer question (until sent). */
  private interviewPicks: Record<string, string[]> = {};

  /** Guided or Chat. A new chat is a free conversation until Guided is chosen. */
  get chatMode(): ChatMode {
    return this.activeConversation?.mode ?? 'chat';
  }

  /** The Guided / Chat switch shows in project chats (not while a catalog agent runs the chat). */
  get showModeSwitch(): boolean {
    const projectId = this.activeConversation ? this.activeConversation.projectId : this.selectedProjectId;
    return !!projectId && !(this.agentsEnabled && this.selectedAgentId);
  }

  /** The question waiting for an answer, for the progress note in the prompt bar. */
  get openQuestion(): InterviewAsk | null {
    return this.activeConversation ? this.conversations.openInterview(this.activeConversation.id)?.ask ?? null : null;
  }

  setChatMode(mode: ChatMode): void {
    if (mode === this.chatMode || this.isTyping) return;
    if (this.activeConversation) {
      this.conversations.setMode(this.activeConversation.id, mode);
      this.shouldScroll = true;
      this.voiceMessage = mode === 'guided' ? 'Guided questions on. Answer each question, or switch back to Chat at any time.' : 'Chat mode. Questions are paused.';
      this.focusPrompt();
      return;
    }
    if (mode === 'guided') this.startGuidedChat(false);
  }

  /** Opens a guided chat for the selected project, with the same context and people a new chat would have. */
  startGuidedChat(replaceUrl: boolean): void {
    const projectId = this.selectedProjectId;
    if (!projectId || this.activeConversation) return;
    const conversation = this.conversations.startProjectChat(projectId, {
      contextIds: this.selectedContextIds,
      attachments: this.attachments,
      collaborators: this.newChatCollaborators,
      teamIds: this.newChatTeamIds,
      excludedTeamIds: this.newChatExcludedTeamIds,
      excludedMembers: this.newChatExcludedMembers
    });
    this.resetNewChatMembership();
    this.shouldScroll = true;
    this.router.navigate(['/psc', 'home', conversation.artifactId, conversation.id], { replaceUrl });
  }

  /** The card is live only for the question waiting for an answer, in Guided mode. */
  isLiveQuestion(message: AiMessage): boolean {
    const ask = interviewOf(message);
    return ask?.status === 'open' && this.chatMode === 'guided';
  }

  isInterviewPicked(message: AiMessage, option: string): boolean {
    return !!this.interviewPicks[message.id]?.includes(option);
  }

  /** Single-answer questions send on click; multi-answer questions collect picks until Send. */
  pickInterview(message: AiMessage, option: string): void {
    const ask = interviewOf(message);
    if (!ask || !this.isLiveQuestion(message) || this.isTyping) return;
    if (!ask.multi) {
      this.answerQuestion(message, option);
      return;
    }
    const picks = this.interviewPicks[message.id] ?? [];
    this.interviewPicks[message.id] = picks.includes(option) ? picks.filter(o => o !== option) : [...picks, option];
  }

  interviewPickCount(message: AiMessage): number {
    return this.interviewPicks[message.id]?.length ?? 0;
  }

  sendInterviewPicks(message: AiMessage): void {
    const picks = this.interviewPicks[message.id] ?? [];
    if (picks.length) this.answerQuestion(message, picks.join(', '));
  }

  /** Skip the waiting question (from the card or the prompt bar). */
  skipQuestion(message?: AiMessage): void {
    const conv = this.activeConversation;
    const target = message ?? (conv ? this.conversations.openInterview(conv.id)?.message : undefined);
    if (target) this.answerQuestion(target, null);
  }

  private answerQuestion(message: AiMessage, answer: string | null): void {
    const conv = this.activeConversation;
    if (!conv || this.isTyping) return;
    this.conversations.answerInterview(conv.id, message.id, answer, { artifactId: this.selectedArtifact, contextNames: this.contextLabels, sharedWith: this.sharedWith });
    delete this.interviewPicks[message.id];
    this.shouldScroll = true;
    this.focusPrompt();
  }

  /** A next step offered after the interview: pick that document type and pre-fill the request. */
  useNextStep(step: NextStep): void {
    const p = this.selectedProject;
    this.selectArtifact(step.artifactId);
    this.promptText = `Create a ${getArtifactLabel(step.artifactId)} for ${p?.name ?? 'this project'} from the project brief.`;
    this.refineUndo = null;
    this.focusPrompt(true);
  }

  /** Set when Send was pressed without a project: the prompt is sent once one is picked. */
  sendAfterProject = false;
  private carryContext: { contextIds: string[]; attachments: ContextAttachment[] } | null = null;

  sendPrompt(): void {
    const prompt = this.promptText.trim();
    if (!prompt || this.isTyping || this.isRefining) return;

    // Every chat belongs to a project: ask for one first, then send.
    const hasProject = this.activeConversation ? !!this.activeConversation.projectId : !!this.selectedProjectId;
    if (!hasProject) {
      this.sendAfterProject = true;
      this.voiceMessage = 'Choose a project for this chat. Your message is sent as soon as you pick one.';
      if (this.openMenu !== 'project') this.toggleMenu('project');
      return;
    }
    this.sendAfterProject = false;

    const contextNames = this.contextLabels;
    const lc = this.workspaceLifecycle;
    // Only when the chat keeps its lifecycle context (the PM can remove it).
    const lifecycle = lc && this.attachments.some(a => a.kind === 'pdlc') ? this.lifecycles.summary(lc) : undefined;
    const options = { artifactId: this.selectedArtifact, contextNames, lifecycle, workflowNote: this.workflowNote(), sharedWith: this.sharedWith, agentId: this.selectedAgentId ?? undefined };

    this.clearPrompt();
    this.refineUndo = null;
    this.voiceMessage = '';
    this.shouldScroll = true;
    this.autoResizePrompt();

    if (this.activeConversation) {
      this.conversations.sendMessage(this.activeConversation.id, prompt, options);
      return;
    }

    const conversation = this.conversations.startConversation(prompt, {
      ...options,
      contextIds: this.selectedContextIds,
      attachments: this.attachments,
      projectId: this.selectedProjectId ?? undefined,
      workflowId: this.selectedWorkflowId ?? undefined,
      collaborators: this.newChatCollaborators,
      teamIds: this.newChatTeamIds,
      excludedTeamIds: this.newChatExcludedTeamIds,
      excludedMembers: this.newChatExcludedMembers
    });
    this.resetNewChatMembership();
    this.router.navigate(['/psc', 'home', conversation.artifactId, conversation.id]);
  }

  submitOnEnter(event: Event): void {
    if (!(event as KeyboardEvent).shiftKey) {
      event.preventDefault();
      this.sendPrompt();
    }
  }

  formatMessage(content: string): string {
    return content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }

  trackDoc(_: number, d: ProjectDocument): string {
    return `${d.chat.id}:${d.artifact.id}`;
  }

  trackByLabel(_: number, g: { label: string }): string {
    return g.label;
  }

  private applyRouteState(state: RouteState): void {
    const { artifactId, conversationId, openArtifactId, conversation, pending, kickoff, contextId } = state;

    if (artifactId && !isArtifactOptionId(artifactId)) {
      this.router.navigate(['/psc', 'home'], { replaceUrl: true, queryParamsHandling: 'preserve' });
      return;
    }

    // Unknown or deleted conversation → fall back to a fresh prompt for that artifact.
    if (conversationId && !conversation) {
      this.router.navigate(['/psc', 'home', ...(artifactId ? [artifactId] : [])], { replaceUrl: true });
      return;
    }

    // Keep the artifact segment in sync with the conversation it belongs to.
    if (conversation && artifactId !== conversation.artifactId) {
      this.router.navigate(['/psc', 'home', conversation.artifactId, conversation.id], { replaceUrl: true, queryParamsHandling: 'preserve' });
      return;
    }

    // Unknown project in ?project= → drop it.
    const projectId = conversation ? conversation.projectId ?? null : state.projectId;
    if (!conversation && projectId && !this.mockData.findProject(projectId)) {
      this.router.navigate([], { relativeTo: this.route, queryParams: { project: null, kickoff: null }, queryParamsHandling: 'merge', replaceUrl: true });
      return;
    }
    const projectChanged = projectId !== this.selectedProjectId;
    if (projectChanged) { this.lifecycleNote = ''; this.panelOverlay = false; this.chatQuery = ''; this.cancelChatEdit(); }
    this.selectedProjectId = projectId;

    const switched = (conversation?.id ?? null) !== (this.activeConversation?.id ?? null);
    const wasDocked = this.docked;

    this.activeConversation = conversation ?? null;
    this.messages = conversation?.messages ?? [];
    this.isTyping = pending;

    // Opening another chat (or a new one) always shows the conversation.
    if (switched || projectChanged) this.projectTab = 'chat';

    if (switched) {
      this.clearPrompt();
      this.refineUndo = null;
      this.autoResizePrompt();
      this.voiceMessage = '';
      this.resetNewChatMembership();
      this.selectedWorkflowId = conversation?.workflowId ?? null;
      this.selectedAgentId = this.agentsEnabled ? conversation?.agentId ?? null : null;
      if (conversation) {
        this.selectedArtifact = conversation.artifactId;
        this.selectedContextIds = [...conversation.contextIds];
        this.attachments = [...(conversation.attachments ?? [])];
      } else {
        this.applyNewChatSelection(artifactId);
        this.resetContextSelection();
      }
    } else if (!conversation) {
      this.applyNewChatSelection(artifactId);
      if (projectChanged) { this.resetContextSelection(); this.resetNewChatMembership(); }
    } else if (projectChanged) {
      // The open chat was moved into (or out of) a project: pick up its new context.
      this.selectedContextIds = [...conversation.contextIds];
      this.attachments = [...(conversation.attachments ?? [])];
    }

    // Golden workflow chats: the next message drafts the first step without a draft yet.
    const wf = getWorkflow(conversation?.workflowId);
    if (conversation && wf && !pending) {
      this.selectedWorkflowId = wf.id;
      this.selectedArtifact = wf.steps[workflowStepIndex(wf, conversation.messages.flatMap(m => m.artifacts || []))];
    }

    // "Use in chat" from Product Memory: ground the new chat in that item (on top of the project defaults).
    if (!conversation && contextId) {
      const ref = this.memory.resolve([contextId])[0];
      if (ref && !ref.unavailable && !this.selectedContextIds.includes(ref.id)) this.selectedContextIds = [...this.selectedContextIds, ref.id];
      if (ref) this.voiceMessage = `Grounded in ${this.memory.label(ref)} — describe what you need.`;
      this.focusPrompt();
      this.router.navigate([], { relativeTo: this.route, queryParams: { context: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    // "Use in chat" from the Agent Catalog: select that agent for the new chat.
    if (!conversation && state.agentId && this.agentsEnabled) {
      const agent = getAgent(state.agentId);
      if (agent) {
        this.selectedAgentId = agent.name;
        this.agentTrack = agent.track;
        this.voiceMessage = `${agent.name} runs on your next message${this.agentDraftLabel ? ' and drafts a ' + this.agentDraftLabel : ''}. Describe what you need.`;
        this.focusPrompt();
      }
      this.router.navigate([], { relativeTo: this.route, queryParams: { agent: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    // Arriving with a prompt (e.g. "Iterate in chat" from the Repository): pre-fill it, ready to finish and send.
    if (!conversation && state.prompt) {
      this.promptText = state.prompt;
      this.refineUndo = null;
      this.focusPrompt(true);
      this.router.navigate([], { relativeTo: this.route, queryParams: { prompt: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    // Send was pressed before a project was picked: keep what was added on Home, then send it in the project.
    if (!conversation && this.sendAfterProject && this.selectedProjectId) {
      const carry = this.carryContext;
      this.carryContext = null;
      if (carry) {
        this.selectedContextIds = [...new Set([...this.selectedContextIds, ...carry.contextIds])];
        this.attachments = [...this.attachments, ...carry.attachments.filter(a => !this.attachments.some(x => x.id === a.id))];
      }
      setTimeout(() => this.sendPrompt());
    }

    // Just created a project: open its guided chat (the AI asks questions to learn the project).
    if (!conversation && state.guided) {
      if (this.selectedProjectId) setTimeout(() => this.startGuidedChat(true));
      else this.router.navigate([], { relativeTo: this.route, queryParams: { guided: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    // Arriving from the New Project wizard: pre-fill a first prompt for the project, ready to send.
    if (!conversation && kickoff) {
      const p = this.selectedProject;
      if (p) {
        this.promptText = isChatMode(this.selectedArtifact)
          ? `Let’s get started on ${p.name}.${p.description ? ' ' + p.description : ''}`
          : `Create a ${getArtifactLabel(this.selectedArtifact)} for ${p.name}.${p.description ? ' ' + p.description : ''}`;
        this.refineUndo = null;
        this.focusPrompt(true);
      }
      this.router.navigate([], { relativeTo: this.route, queryParams: { kickoff: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    // The AI just produced a newer version of the open document → follow it on the canvas.
    if (conversation && openArtifactId && !switched) {
      const all = conversation.messages.flatMap(m => m.artifacts || []);
      const open = all.find(a => a.id === openArtifactId);
      const fresh = all.filter(a => !this.seenArtifactIds.has(a.id));
      const newer = open && fresh.reverse().find(a => a.type === open.type && a.version > open.version);
      if (newer && !this.canvas.dirty()) {
        this.seenArtifactIds = new Set(all.map(a => a.id));
        this.router.navigate([], { relativeTo: this.route, queryParams: { artifact: newer.id }, queryParamsHandling: 'merge', replaceUrl: true });
        this.canvas.showToast('success', `Updated to v${newer.version} by the AI — see what changed in Compare`);
        return;
      }
    }
    // A reply just drafted a document → open it in the preview straight away.
    // (The reply lands while the chat is still marked pending, so don't wait for pending to clear.)
    if (conversation && !openArtifactId && !switched) {
      const fresh = conversation.messages.flatMap(m => m.artifacts || []).filter(a => !this.seenArtifactIds.has(a.id));
      const latest = fresh[fresh.length - 1];
      if (latest) {
        this.seenArtifactIds = new Set(conversation.messages.flatMap(m => (m.artifacts || []).map(a => a.id)));
        this.router.navigate([], { relativeTo: this.route, queryParams: { artifact: latest.id }, queryParamsHandling: 'merge', replaceUrl: true });
        return;
      }
    }
    this.seenArtifactIds = new Set(conversation?.messages.flatMap(m => (m.artifacts || []).map(a => a.id)) ?? []);

    if (conversation && openArtifactId && this.conversations.findArtifact(conversation.id, openArtifactId)) {
      this.canvas.open(conversation.id, openArtifactId);
    } else {
      this.canvas.close();
      if (conversation && openArtifactId) this.closeArtifact(); // stale/unknown artifact id in the URL
    }

    this.shouldScroll = true;
    if (!wasDocked && this.docked && !switched) this.focusPrompt();
  }

  /**
   * A new chat starts with no context selected: the PM picks what to ground it in from Add context
   * (or "Use project knowledge"). Files they already picked stay.
   */
  private resetContextSelection(): void {
    this.selectedContextIds = [];
    this.attachments = this.attachments.filter(a => a.kind === 'file' && !a.id.startsWith('pfile-'));
  }

  /**
   * Empties the prompt. Also clears the textarea directly: with event coalescing, Enter can arrive in the
   * same frame as the last keystroke, so ngModel never saw the typed text and '' would look like "no change".
   */
  private clearPrompt(): void {
    this.promptText = '';
    const el = this.promptInput?.nativeElement;
    if (el) el.value = '';
  }

  private focusPrompt(caretToEnd = false): void {
    this.autoResizePrompt();
    setTimeout(() => {
      const el = this.promptInput?.nativeElement;
      if (!el) return;
      el.focus();
      if (caretToEnd) {
        el.setSelectionRange(el.value.length, el.value.length);
        el.scrollTop = el.scrollHeight;
      }
    });
  }
}
