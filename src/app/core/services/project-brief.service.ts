import { Injectable, inject, signal } from '@angular/core';
import { PROJECT_INTERVIEW, InterviewQuestion, interviewQuestion } from '../constants/project-interview';
import { ProductMemoryService } from './product-memory.service';

const STORAGE_KEY = 'psc.project-brief.v1';

export interface BriefAnswer {
  questionId: string;
  /** Empty when the question was skipped. */
  answer: string;
  at: string;
}

interface BriefState {
  /** projectId → answers in the order given. */
  answers: Record<string, BriefAnswer[]>;
  /** projectId → Product Memory entry made when the brief was first finished. */
  memoryIds: Record<string, string>;
}

/**
 * What the AI has learned about each project from the guided questions. It belongs to the project, not to
 * one chat: every chat in the project reads it, so the user never has to answer the same question twice.
 */
@Injectable({ providedIn: 'root' })
export class ProjectBriefService {
  private readonly memory = inject(ProductMemoryService);
  private readonly state = signal<BriefState>(this.load());

  answers(projectId: string | null | undefined): BriefAnswer[] {
    return projectId ? this.state().answers[projectId] ?? [] : [];
  }

  /** questionId → answer, for the questions actually answered (not skipped). */
  known(projectId: string | null | undefined): Record<string, string> {
    return Object.fromEntries(this.answers(projectId).filter(a => a.answer).map(a => [a.questionId, a.answer]));
  }

  /** The next question nobody has answered or skipped yet, with its position; null when the brief is complete. */
  next(projectId: string): { question: InterviewQuestion; index: number; total: number } | null {
    const done = new Set(this.answers(projectId).map(a => a.questionId));
    const i = PROJECT_INTERVIEW.findIndex(q => !done.has(q.id));
    return i < 0 ? null : { question: PROJECT_INTERVIEW[i], index: i + 1, total: PROJECT_INTERVIEW.length };
  }

  /** Records an answer (empty string = skipped). Answering again replaces the earlier answer. */
  record(projectId: string, questionId: string, answer: string): void {
    const list = this.answers(projectId).filter(a => a.questionId !== questionId);
    this.patch(s => ({ ...s, answers: { ...s.answers, [projectId]: [...list, { questionId, answer: answer.trim(), at: new Date().toISOString() }] } }));
  }

  /** "Users: Consumers (B2C), Small businesses" lines, in interview order. */
  lines(projectId: string | null | undefined): string[] {
    const known = this.known(projectId);
    return PROJECT_INTERVIEW.filter(q => known[q.id]).map(q => `${q.label}: ${known[q.id]}`);
  }

  label(questionId: string): string {
    return interviewQuestion(questionId)?.label ?? questionId;
  }

  /** Saves the finished brief to Product Memory (pinned), once per project, so it is offered as chat context. */
  saveToMemory(projectId: string, projectName: string): void {
    if (this.state().memoryIds[projectId]) return;
    const lines = this.lines(projectId);
    if (!lines.length) return;
    const entry = this.memory.addEntry({
      type: 'context',
      title: `Project brief: ${projectName}`,
      summary: lines.join(' · '),
      projectId,
      tags: ['project-brief'],
      pinned: true
    });
    this.patch(s => ({ ...s, memoryIds: { ...s.memoryIds, [projectId]: entry.id } }));
  }

  private patch(fn: (s: BriefState) => BriefState): void {
    const next = fn(this.state());
    this.state.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: keep in-memory state */
    }
  }

  private load(): BriefState {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (parsed && typeof parsed === 'object') return { answers: parsed.answers ?? {}, memoryIds: parsed.memoryIds ?? {} };
    } catch {
      /* fall through */
    }
    return { answers: {}, memoryIds: {} };
  }
}
