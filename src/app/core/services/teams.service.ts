import { Injectable, computed, inject, signal } from '@angular/core';
import { Team, TeamMember } from '../models/psc.models';
import { PscMockDataService } from './psc-mock-data.service';
import { StudioApiService } from './studio/studio-api.service';
import type { StudioPerson, StudioTeam } from './studio/studio-api.models';
import { SyncNoticeService } from './studio/sync-notice.service';

const STORAGE_KEY = 'psc.teams.v1';

interface TeamsState {
  members: TeamMember[];
  teams: Team[];
}

export type MemberInput = Pick<TeamMember, 'name' | 'role' | 'email' | 'skills' | 'availability'>;
export type TeamInput = Pick<Team, 'name' | 'description' | 'memberIds' | 'projectIds'>;

/**
 * People and teams (Teams page). Teams are assigned to projects, and people or whole teams
 * can be added to a chat from the prompt bar's Team Collaboration.
 *
 * With the studio API, the server holds them: changes show at once, are saved in the background, and are undone
 * (with a message) if the save fails. Without it, they're kept in this browser (localStorage) as before.
 */
@Injectable({ providedIn: 'root' })
export class TeamsService {
  private readonly data = inject(PscMockDataService);
  private readonly api = inject(StudioApiService);
  private readonly notice = inject(SyncNoticeService);
  private readonly remote = this.api.enabled;
  private readonly state = signal<TeamsState>(this.remote ? { members: [], teams: [] } : this.load());

  /** API mode: the server's people and teams (called by StudioBootstrapService before the first screen). */
  hydrate(people: StudioPerson[], teams: StudioTeam[]): void {
    this.state.set({ members: [...people], teams: [...teams] });
  }

  readonly members = computed(() => this.state().members);
  readonly teams = computed(() => this.state().teams);

  member(id: string): TeamMember | undefined {
    return this.members().find(m => m.id === id);
  }

  memberByName(name: string): TeamMember | undefined {
    return this.members().find(m => m.name === name);
  }

  team(id: string): Team | undefined {
    return this.teams().find(t => t.id === id);
  }

  membersOf(team: Team): TeamMember[] {
    return team.memberIds.map(id => this.member(id)).filter((m): m is TeamMember => !!m);
  }

  teamsOf(memberId: string): Team[] {
    return this.teams().filter(t => t.memberIds.includes(memberId));
  }

  /** Teams assigned to a project. */
  teamsForProject(projectId: string | null | undefined): Team[] {
    return projectId ? this.teams().filter(t => t.projectIds.includes(projectId)) : [];
  }

  // ── People ──
  addMember(input: MemberInput): TeamMember {
    const c = clean(input);
    const member: TeamMember = { id: this.newId('m'), avatar: initials(input.name), assignedStories: 0, ...c };
    this.sync(
      s => ({ ...s, members: [...s.members, member] }),
      () => this.api.createPerson({ id: member.id, ...c }),
      (s, saved) => ({ ...s, members: s.members.map(m => (m.id === member.id ? saved : m)) }),
      `${c.name}`
    );
    return member;
  }

  updateMember(id: string, input: MemberInput): void {
    const c = clean(input);
    this.sync(
      s => ({ ...s, members: s.members.map(m => (m.id === id ? { ...m, ...c, avatar: initials(input.name) } : m)) }),
      () => this.api.updatePerson(id, c),
      (s, saved) => ({ ...s, members: s.members.map(m => (m.id === id ? saved : m)) }),
      `changes to ${c.name}`
    );
  }

  /** Removes a person and takes them out of every team. */
  removeMember(id: string): void {
    const name = this.member(id)?.name ?? 'that person';
    this.sync(
      s => ({
        members: s.members.filter(m => m.id !== id),
        teams: s.teams.map(t => ({ ...t, memberIds: t.memberIds.filter(x => x !== id) }))
      }),
      () => this.api.removePerson(id),
      null,
      `removing ${name}`
    );
  }

  // ── Teams ──
  addTeam(input: TeamInput): Team {
    const team: Team = { id: this.newId('team'), createdAt: new Date().toISOString(), ...input, name: input.name.trim(), description: input.description.trim() };
    this.sync(
      s => ({ ...s, teams: [...s.teams, team] }),
      () => this.api.createTeam({ id: team.id, name: team.name, description: team.description, memberIds: team.memberIds, projectIds: team.projectIds }),
      (s, saved) => ({ ...s, teams: s.teams.map(t => (t.id === team.id ? saved : t)) }),
      `the team “${team.name}”`
    );
    return team;
  }

  updateTeam(id: string, input: TeamInput): void {
    const next = { ...input, name: input.name.trim(), description: input.description.trim() };
    this.sync(
      s => ({ ...s, teams: s.teams.map(t => (t.id === id ? { ...t, ...next } : t)) }),
      () => this.api.updateTeam(id, next),
      (s, saved) => ({ ...s, teams: s.teams.map(t => (t.id === id ? saved : t)) }),
      `changes to “${next.name}”`
    );
  }

  removeTeam(id: string): void {
    const name = this.team(id)?.name ?? 'the team';
    this.sync(s => ({ ...s, teams: s.teams.filter(t => t.id !== id) }), () => this.api.removeTeam(id), null, `deleting “${name}”`);
  }

  /** Assign a team to a project, or take it off. */
  toggleProject(teamId: string, projectId: string): void {
    const team = this.team(teamId);
    if (!team) return;
    const projectIds = team.projectIds.includes(projectId) ? team.projectIds.filter(p => p !== projectId) : [...team.projectIds, projectId];
    this.sync(
      s => ({ ...s, teams: s.teams.map(t => (t.id !== teamId ? t : { ...t, projectIds })) }),
      () => this.api.updateTeam(teamId, { projectIds }),
      (s, saved) => ({ ...s, teams: s.teams.map(t => (t.id === teamId ? saved : t)) }),
      `“${team.name}” on that project`
    );
  }

  /**
   * Applies a change at once. Locally it's persisted to this browser. With the API it's sent to the server; the
   * server's copy replaces ours when it answers (`saved`), and the state is put back if the call fails.
   */
  private sync<T>(change: (s: TeamsState) => TeamsState, call: () => Promise<T>, saved: ((s: TeamsState, result: T) => TeamsState) | null, what: string): void {
    const before = this.state();
    this.patch(change);
    if (!this.remote) return;
    call()
      .then(result => { if (saved) this.state.update(s => saved(s, result)); })
      .catch(err => {
        this.state.set(before);
        this.notice.failed(what, err);
      });
  }

  /** New ids: uuids for the API (the server keeps them), short local ids otherwise. */
  private newId(prefix: string): string {
    return this.remote ? crypto.randomUUID() : `${prefix}-${Date.now().toString(36)}`;
  }

  private patch(fn: (s: TeamsState) => TeamsState): void {
    this.state.update(fn);
    if (this.remote) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state())); } catch { /* keep in memory */ }
  }

  private load(): TeamsState {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && Array.isArray(raw.members) && Array.isArray(raw.teams)) return raw;
    } catch { /* fall through to seed */ }
    return this.seed();
  }

  /** Starts from the people that used to live on Integrations › Team Configurator, grouped into a few teams. */
  private seed(): TeamsState {
    const members = [...this.data.teamMembers];
    const ids = (...names: string[]) => names.map(n => members.find(m => m.name === n)?.id).filter((x): x is string => !!x);
    const now = new Date().toISOString();
    const teams: Team[] = [
      { id: 'team-checkout', name: 'Checkout squad', description: 'Payments, cart and checkout for Aava Commerce.', memberIds: ids('Nagarjuna Pagolu', 'Pooja R', 'Bharath Bobbili', 'Madan Vucha'), projectIds: ['p1'], createdAt: now },
      { id: 'team-mobile', name: 'Mobile squad', description: 'iOS and Android apps.', memberIds: ids('Karthik Goyal', 'Abdul Sabir', 'Vignesh Manivannan'), projectIds: ['p2'], createdAt: now },
      { id: 'team-data', name: 'Data & platform', description: 'Analytics, pipelines and shared services.', memberIds: ids('Prithwish Ghosh', 'Satish Pallapu', 'Preetha Venugopal'), projectIds: ['p3', 'p5'], createdAt: now },
      { id: 'team-design', name: 'Design guild', description: 'Product design and research across projects.', memberIds: ids('Pooja R'), projectIds: [], createdAt: now }
    ].map(t => ({ ...t, projectIds: t.projectIds.filter(p => this.data.findProject(p)) }));
    return { members, teams };
  }
}

function clean(input: MemberInput): MemberInput {
  return {
    name: input.name.trim(),
    role: input.role.trim(),
    email: input.email.trim(),
    skills: input.skills.map(s => s.trim()).filter(Boolean),
    availability: Math.max(0, Math.min(100, Math.round(input.availability)))
  };
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?';
}
