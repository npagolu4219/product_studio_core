import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { ProjectLifecycle } from '../../models/psc.models';
import type {
  AiChatAnswer, AiChatRequest, AiDraft, AiDraftRequest, AiRefineRequest, AiStatus, PersonWrite, ProjectWrite, StudioBootstrap, StudioBriefAnswer, StudioPerson, StudioProject, StudioTeam, TeamWrite
} from './studio-api.models';

const TIMEOUT_MS = 15_000;
/** A little longer than the server's default AI_TIMEOUT_MS (60 s), so the server's own timeout message wins. */
const AI_TIMEOUT_MS = 70_000;

/** A failed call, with a message fit to show people. */
export class StudioApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Client for the studio API. `enabled` is false when the build has no API (environment.productApi.baseUrl null):
 * the app then keeps its data in this browser, as before.
 *
 * Writes to the same record go out one after another (a per-record queue), so a quick create-then-edit
 * can't reach the server in the wrong order.
 */
@Injectable({ providedIn: 'root' })
export class StudioApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = environment.productApi.baseUrl?.replace(/\/+$/, '') ?? null;
  readonly enabled = !!this.baseUrl;
  private readonly queues = new Map<string, Promise<unknown>>();

  /** Whether chat answers come from the AI platform. Set at start by StudioBootstrapService; null until then or without an API. */
  readonly ai = signal<AiStatus | null>(null);

  bootstrap(): Promise<StudioBootstrap> {
    return this.call('GET', '/bootstrap');
  }

  aiStatus(): Promise<AiStatus> {
    return this.call('GET', '/ai/status');
  }

  /** One chat answer. Slower than other calls: the server allows the AI service up to AI_TIMEOUT_MS. */
  aiChat(body: AiChatRequest): Promise<AiChatAnswer> {
    return this.call('POST', '/ai/chat', body, AI_TIMEOUT_MS);
  }

  /** A document draft (or a revision of `current`), as canvas sections. */
  aiDraft(body: AiDraftRequest): Promise<AiDraft> {
    return this.call('POST', '/ai/draft', body, AI_TIMEOUT_MS);
  }

  /** The prompt rewritten for a better result. */
  aiRefine(body: AiRefineRequest): Promise<{ text: string }> {
    return this.call('POST', '/ai/refine', body, AI_TIMEOUT_MS);
  }

  createProject(body: ProjectWrite & { id: string; name: string }): Promise<StudioProject> {
    return this.queued(`project:${body.id}`, () => this.call('POST', '/projects', body));
  }
  updateProject(id: string, body: ProjectWrite): Promise<StudioProject> {
    return this.queued(`project:${id}`, () => this.call('PATCH', `/projects/${enc(id)}`, body));
  }
  putLifecycle(id: string, body: ProjectLifecycle): Promise<ProjectLifecycle> {
    return this.queued(`project:${id}`, () => this.call('PUT', `/projects/${enc(id)}/lifecycle`, body));
  }
  putBrief(id: string, questionId: string, answer: string): Promise<StudioBriefAnswer> {
    return this.queued(`project:${id}`, () => this.call('PUT', `/projects/${enc(id)}/brief/${enc(questionId)}`, { answer }));
  }

  createPerson(body: PersonWrite & { id: string; name: string; email: string }): Promise<StudioPerson> {
    return this.queued(`person:${body.id}`, () => this.call('POST', '/people', body));
  }
  updatePerson(id: string, body: PersonWrite): Promise<StudioPerson> {
    return this.queued(`person:${id}`, () => this.call('PATCH', `/people/${enc(id)}`, body));
  }
  removePerson(id: string): Promise<void> {
    return this.queued(`person:${id}`, () => this.call('DELETE', `/people/${enc(id)}`));
  }

  createTeam(body: TeamWrite & { id: string; name: string }): Promise<StudioTeam> {
    return this.queued(`team:${body.id}`, () => this.call('POST', '/teams', body));
  }
  updateTeam(id: string, body: TeamWrite): Promise<StudioTeam> {
    return this.queued(`team:${id}`, () => this.call('PATCH', `/teams/${enc(id)}`, body));
  }
  removeTeam(id: string): Promise<void> {
    return this.queued(`team:${id}`, () => this.call('DELETE', `/teams/${enc(id)}`));
  }

  /** Runs fn after the previous write for the same key has settled (whether it worked or not). */
  private queued<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.queues.get(key) ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(fn);
    this.queues.set(key, next);
    void next.catch(() => undefined).finally(() => {
      if (this.queues.get(key) === next) this.queues.delete(key);
    });
    return next;
  }

  private async call<T>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown, timeoutMs = TIMEOUT_MS): Promise<T> {
    if (!this.baseUrl) throw new StudioApiError('No API is configured for this build.', 0);
    try {
      return await firstValueFrom(this.http.request<T>(method, `${this.baseUrl}/api/studio${path}`, { body }).pipe(timeout(timeoutMs)));
    } catch (err) {
      throw this.toError(err);
    }
  }

  private toError(err: unknown): StudioApiError {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return new StudioApiError(`Can’t reach the server at ${this.baseUrl}.`, 0);
      const message = (err.error as { message?: string } | null)?.message;
      return new StudioApiError(message || `The server answered ${err.status} ${err.statusText}.`, err.status);
    }
    if (err instanceof Error && err.name === 'TimeoutError') return new StudioApiError('The server took too long to answer.', 0);
    return new StudioApiError('Something went wrong talking to the server.', 0);
  }
}

const enc = encodeURIComponent;
