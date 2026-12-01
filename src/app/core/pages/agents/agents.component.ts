import { Component, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import {
  AGENT_ARTIFACTS, AGENT_KINDS, AGENT_TRACKS, AgentIndexEntry, AgentKind, AgentPhase, AgentTrack, PM_STAGES, PmStage,
  SOURCE_KINDS, agentCount, groupByPhase, searchAgents
} from '../../constants/agent-catalog';
import { AGENT_DETAILS, AGENT_TRACK_INFO } from '../../constants/agent-catalog.details';
import { getArtifactLabel } from '../../constants/artifact-options';

type View = 'flow' | 'catalog';

/**
 * Agent Catalog: every L0 agent by track and phase. The phase flow shows what each phase is for and its
 * project-management stage; the catalog shows each agent's inputs, outputs, tools and guardrails.
 * "Use in chat" opens a new chat with that agent selected in the prompt bar.
 */
@Component({
  selector: 'app-psc-agents',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './agents.component.html',
  styleUrl: './agents.component.scss'
})
export class AgentsComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly tracks = AGENT_TRACKS.map(t => ({ ...t, count: agentCount(t.id) }));
  readonly kinds = AGENT_KINDS;
  readonly kindIds = Object.keys(AGENT_KINDS) as AgentKind[];
  readonly stages = PM_STAGES;
  readonly stageIds = Object.keys(PM_STAGES) as PmStage[];
  readonly sourceKinds = SOURCE_KINDS;
  readonly details = AGENT_DETAILS;
  readonly total = this.tracks.reduce((n, t) => n + t.count, 0);

  track: AgentTrack = 'pe';
  view: View = 'flow';
  query = '';
  kindFilter: AgentKind | null = null;
  expanded = new Set<string>();

  constructor() {
    const q = this.route.snapshot.queryParamMap;
    const t = q.get('track') as AgentTrack | null;
    if (t && this.tracks.some(x => x.id === t)) this.track = t;
    const agent = q.get('agent');
    if (agent && AGENT_DETAILS[agent]) {
      const entry = searchAgents('').find(a => a.name === agent);
      if (entry) { this.track = entry.track; this.view = 'catalog'; this.expanded.add(agent); this.scrollTo(agent); }
    }
  }

  get trackInfo() { return AGENT_TRACK_INFO.find(t => t.id === this.track); }

  get filtered(): AgentIndexEntry[] {
    return searchAgents(this.query, this.track).filter(a => !this.kindFilter || a.kind === this.kindFilter);
  }

  get groups(): { phase: AgentPhase; agents: AgentIndexEntry[] }[] { return groupByPhase(this.filtered); }

  /** Kinds that occur in this track, with counts (the legend doubles as a filter). */
  get kindCounts(): { id: AgentKind; count: number }[] {
    const list = searchAgents('', this.track);
    return this.kindIds.map(id => ({ id, count: list.filter(a => a.kind === id).length })).filter(k => k.count);
  }

  get hasLifecycle(): boolean { return this.groups.some(g => g.phase.stage); }

  setTrack(t: AgentTrack): void {
    this.track = t;
    this.kindFilter = null;
    this.router.navigate([], { relativeTo: this.route, queryParams: { track: t === 'pe' ? null : t, agent: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  toggleKind(k: AgentKind): void { this.kindFilter = this.kindFilter === k ? null : k; }

  toggle(name: string): void {
    if (this.expanded.has(name)) this.expanded.delete(name); else this.expanded.add(name);
  }

  /** From the flow: show that agent's full card. */
  openAgent(name: string): void {
    this.view = 'catalog';
    this.expanded.add(name);
    this.scrollTo(name);
  }

  useInChat(a: AgentIndexEntry, event?: Event): void {
    event?.stopPropagation();
    this.router.navigate(['/psc', 'home'], { queryParams: { agent: a.name } });
  }

  draftsLabel(a: AgentIndexEntry): string | null {
    const id = AGENT_ARTIFACTS[a.name];
    return id ? getArtifactLabel(id) : null;
  }

  stageOf(p: AgentPhase) { return p.stage ? PM_STAGES[p.stage] : null; }

  /** `code` and **bold** from the catalog text, escaped first. */
  fmt(text: string): string {
    return (text || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  domId(name: string): string { return 'agent-' + name.replace(/[^a-zA-Z0-9-]/g, '-'); }

  trackByName(_: number, a: AgentIndexEntry): string { return a.name; }
  trackByPhase(_: number, g: { phase: AgentPhase }): string { return g.phase.id; }

  private scrollTo(name: string): void {
    setTimeout(() => this.host.nativeElement.querySelector(`#${this.domId(name)}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80);
  }
}
