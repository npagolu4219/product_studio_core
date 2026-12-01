/**
 * Agent catalog: the L0 agents a chat can run and the catalog page lists.
 * The data comes from the Agent Catalog (agents, inputs, outputs, tools, guardrails) merged with the
 * Platform Engineering phase flow (agent kind, phase purpose and the PM lifecycle stage).
 * Light index (name, phase, kind, summary) lives in agent-catalog.data.ts; full card detail in agent-catalog.details.ts.
 */
import { AGENT_INDEX, AGENT_PHASES } from './agent-catalog.data';

export type AgentTrack = 'pe' | 'data' | 'mod' | 'ops';
/** Analyst · Architect · Planner · Generator · Test · Verifier/Gate · Orchestrator · Code-only */
export type AgentKind = 'A' | 'R' | 'P' | 'G' | 'T' | 'V' | 'O' | 'C';
/** Initiating · Planning · Executing · Monitoring & Controlling · Closing */
export type PmStage = 'I' | 'P' | 'E' | 'M' | 'C';
/** Human-authored · external system · prior agent output · knowledge base · never read */
export type AgentSourceKind = 'human' | 'ext' | 'agent' | 'kb' | 'neg';

export interface AgentPhase {
  id: string;
  track: AgentTrack;
  /** "Phase 2.5"; empty for groups that are not lifecycle phases (Orchestration, DMS…). */
  number: string;
  title: string;
  cadence: string;
  color: string;
  /** "Why this band exists" notes from the catalog. */
  notes: { title: string; text: string }[];
  stage?: PmStage | null;
  purpose?: string;
  /** What the phase means in project-management terms. */
  pmMeaning?: string;
  /** The question the phase answers. */
  question?: string;
}

export interface AgentIndexEntry {
  name: string;
  track: AgentTrack;
  phaseId: string;
  kind: AgentKind;
  /** One line: what the agent does. */
  summary: string;
  isNew: boolean;
  codeOnly: boolean;
  /** Also used on the legacy-modernisation track. */
  reused: boolean;
  inputs: string;
  outputs: string;
}

export interface AgentSource { kind: AgentSourceKind; text: string; }
export interface AgentNote { phase: string; title: string; mode: string; text: string; }

export interface AgentDetail {
  description: string;
  humanGate: string;
  /** Previous name(s). */
  was: string;
  inputs: string;
  sources: AgentSource[];
  outputs: string;
  tools: string[];
  toolsNote: string;
  kbs: string[];
  kbsNote: string;
  guardrails: string[];
  guardrailsNote: string;
  qualityGate: string;
  proposedAmendment: boolean;
  guardrailsAdded: string[];
  /** How the agent is reused on the legacy-modernisation track. */
  modernisation: AgentNote[];
  /** Other phases a modernisation agent is invoked in. */
  alsoInvoked: AgentNote[];
}

export interface AgentTable { title: string; head: string[]; rows: string[][]; }
export interface AgentTrackInfo { id: AgentTrack; title: string; description: string; callout: string; tables: AgentTable[]; }

export const AGENT_KINDS: Record<AgentKind, { label: string; color: string; icon: string }> = {
  A: { label: 'Analyst', color: '#7c3aed', icon: 'scan-search' },
  R: { label: 'Architect', color: '#0e7490', icon: 'compass' },
  P: { label: 'Planner', color: '#0a7e8c', icon: 'list-tree' },
  G: { label: 'Generator', color: '#2563eb', icon: 'sparkles' },
  T: { label: 'Test', color: '#be185d', icon: 'clipboard-check' },
  V: { label: 'Verifier / Gate', color: '#b45309', icon: 'shield-check' },
  O: { label: 'Orchestrator', color: '#475569', icon: 'route' },
  C: { label: 'Code-only', color: '#6b7280', icon: 'cpu' }
};

export const PM_STAGES: Record<PmStage, { label: string; color: string }> = {
  I: { label: 'Initiating', color: '#7c3aed' },
  P: { label: 'Planning', color: '#0a7e8c' },
  E: { label: 'Executing', color: '#2563eb' },
  M: { label: 'Monitoring & Controlling', color: '#d4880f' },
  C: { label: 'Closing', color: '#1b8c3a' }
};

export const SOURCE_KINDS: Record<AgentSourceKind, { label: string; color: string }> = {
  human: { label: 'Human', color: '#ad1457' },
  ext: { label: 'External', color: '#8a4400' },
  agent: { label: 'Agent', color: '#0a7e8c' },
  kb: { label: 'KB', color: '#b7791f' },
  neg: { label: 'Never reads', color: '#b3261e' }
};

export const AGENT_TRACKS: { id: AgentTrack; label: string; short: string; icon: string }[] = [
  { id: 'pe', label: 'Platform Engineering', short: 'Platform', icon: 'blocks' },
  { id: 'data', label: 'Data', short: 'Data', icon: 'database' },
  { id: 'mod', label: 'Legacy Modernisation', short: 'Modernisation', icon: 'refresh-cw' },
  { id: 'ops', label: 'Operations', short: 'Operations', icon: 'activity' }
];

/** Agents whose output is one of Product Studio's document types: running one in chat drafts that document. */
export const AGENT_ARTIFACTS: Record<string, string> = {
  'L0-vision-idea-intake': 'ideation',
  'L0-vision-market-analyzer': 'market',
  'L0-vision-statement-generator': 'goal',
  'L0-requirements-prd-composer': 'prd',
  'L0-inception-epic-creator': 'epic',
  'L0-inception-feature-decomposer': 'feature',
  'L0-inception-story-generator': 'story',
  'L0-planning-roadmap-creator': 'roadmap'
};

export const AGENTS: AgentIndexEntry[] = AGENT_INDEX;
export const PHASES: AgentPhase[] = AGENT_PHASES;

const BY_NAME = new Map(AGENTS.map(a => [a.name, a]));
const PHASE_BY_ID = new Map(PHASES.map(p => [p.id, p]));

export function getAgent(name: string | null | undefined): AgentIndexEntry | undefined {
  return name ? BY_NAME.get(name) : undefined;
}

export function agentPhase(agent: AgentIndexEntry): AgentPhase | undefined {
  return PHASE_BY_ID.get(agent.phaseId);
}

/** "Phase 2.5 · Test Foundation", or the group name for non-lifecycle groups. */
export function phaseLabel(p: AgentPhase | undefined): string {
  if (!p) return '';
  return p.number ? `${p.number} · ${p.title}` : p.title;
}

/** Name without the L0- prefix, for tight spaces ("vision-market-analyzer"). */
export function agentShortName(name: string): string {
  return name.replace(/^L0-/, '');
}

export function searchAgents(query: string, track?: AgentTrack | 'all'): AgentIndexEntry[] {
  const q = query.trim().toLowerCase();
  return AGENTS.filter(a =>
    (!track || track === 'all' || a.track === track) &&
    (!q || `${a.name} ${a.summary} ${AGENT_KINDS[a.kind].label} ${phaseLabel(agentPhase(a))}`.toLowerCase().includes(q)));
}

/** Agents grouped by phase, in catalog order. */
export function groupByPhase(list: AgentIndexEntry[]): { phase: AgentPhase; agents: AgentIndexEntry[] }[] {
  return PHASES
    .map(phase => ({ phase, agents: list.filter(a => a.phaseId === phase.id) }))
    .filter(g => g.agents.length);
}

export function agentCount(track: AgentTrack): number {
  return AGENTS.filter(a => a.track === track).length;
}
