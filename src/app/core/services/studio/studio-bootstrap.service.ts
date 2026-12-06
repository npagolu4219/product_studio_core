import { Injectable, inject, signal } from '@angular/core';
import { CURRENT_USER } from '../../constants/current-user';
import { applyProjectColors } from '../../constants/project-visuals';
import { ProjectBriefService } from '../project-brief.service';
import { ProjectLifecycleService } from '../project-lifecycle.service';
import { PscMockDataService } from '../psc-mock-data.service';
import { TeamsService } from '../teams.service';
import { StudioApiService } from './studio-api.service';
import { SyncNoticeService } from './sync-notice.service';

/**
 * Loads the workspace from the studio API before the first screen (app initializer) and hands it to the data
 * services: you, people, teams, projects (with colours), lifecycles and guided-mode briefs.
 * Without an API configured it does nothing and the app keeps using sample data and this browser's storage.
 * If loading fails, the app still opens; the shell explains the problem and offers to try again.
 */
@Injectable({ providedIn: 'root' })
export class StudioBootstrapService {
  private readonly api = inject(StudioApiService);
  private readonly data = inject(PscMockDataService);
  private readonly teams = inject(TeamsService);
  private readonly lifecycles = inject(ProjectLifecycleService);
  private readonly briefs = inject(ProjectBriefService);
  private readonly notice = inject(SyncNoticeService);

  /** Workspace name, once loaded (API mode). */
  readonly workspace = signal<string | null>(null);

  async load(): Promise<void> {
    if (!this.api.enabled) return;
    try {
      const b = await this.api.bootstrap();
      this.data.hydrate(b.projects, b.people);
      this.teams.hydrate(b.people, b.teams);
      this.lifecycles.hydrate(b.lifecycles);
      this.briefs.hydrate(b.briefs);
      applyProjectColors(Object.fromEntries(b.projects.filter(p => p.colorIndex != null).map(p => [p.id, p.colorIndex!])));
      Object.assign(CURRENT_USER, {
        name: b.me.name,
        firstName: b.me.name.split(/\s+/)[0] || b.me.name,
        initials: b.me.initials || b.me.name.slice(0, 1).toUpperCase(),
        role: b.me.role || CURRENT_USER.role,
        email: b.me.email
      });
      this.workspace.set(b.tenant.name);
      // Which service answers chat. Not fatal: without it, chat keeps its built-in replies.
      this.api.aiStatus().then(s => this.api.ai.set(s)).catch(() => this.api.ai.set(null));
      this.notice.loadError.set(null);
    } catch (err) {
      this.notice.loadError.set(err instanceof Error ? err.message : 'The server could not be reached.');
    }
  }
}
