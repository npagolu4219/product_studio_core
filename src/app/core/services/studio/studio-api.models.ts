import type { Project, ProjectLifecycle, Team, TeamMember } from '../../models/psc.models';

/**
 * Shapes of the studio API (product_studio_nest_api, /api/studio). Responses match the app's own models;
 * every id is an app id ("p1" for records from the sample data, a uuid for everything new).
 */
export interface StudioProject extends Project {
  uuid: string;
  memberIds: string[];
  colorIndex: number | null;
  role: 'owner' | 'editor' | 'viewer';
}
export interface StudioPerson extends TeamMember { uuid: string }
export interface StudioTeam extends Team { uuid: string }
export interface StudioBriefAnswer { questionId: string; answer: string; at: string }

export interface StudioBootstrap {
  me: { id: string; uuid: string; email: string; name: string; initials: string; role: string };
  tenant: { id: string; slug: string; name: string };
  people: StudioPerson[];
  teams: StudioTeam[];
  projects: StudioProject[];
  lifecycles: Record<string, ProjectLifecycle>;
  briefs: Record<string, StudioBriefAnswer[]>;
}

export interface ProjectWrite {
  id?: string;
  name?: string;
  description?: string;
  status?: Project['status'];
  colorIndex?: number | null;
  progress?: number;
  tags?: string[];
  memoryAutoUpdate?: boolean;
  jiraKey?: string | null;
  adoProject?: string | null;
  memberIds?: string[];
  integrations?: string[];
  ragCollections?: string[];
}
export interface PersonWrite { id?: string; name?: string; role?: string; email?: string; skills?: string[]; availability?: number }
export interface TeamWrite { id?: string; name?: string; description?: string; memberIds?: string[]; projectIds?: string[] }

/** Which service answers chat (GET /api/studio/ai/status). */
export interface AiStatus {
  enabled: boolean;
  provider: 'off' | 'fabric' | 'agent';
  model: string | null;
  /** Retrieval over indexed documents (agent fabric RAG). */
  retrieval?: { enabled: boolean; mode: 'HYBRID' | 'STRICT' | null; defaultCollections: string[] };
}
export interface AiChatRequest {
  projectId?: string;
  prompt: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  contextNames: string[];
  kind: 'chat' | 'aside';
}
export interface AiChatAnswer {
  answer: string;
  executionId: string;
  provider: 'fabric' | 'agent';
  model: string | null;
  sources: { title: string; snippet: string }[];
  /** Whether the answer came from retrieval, and which collections were searched. */
  retrieval?: { used: boolean; collections: string[]; mode: 'HYBRID' | 'STRICT' | null };
}

export interface AiDraftRequest {
  projectId?: string;
  type: string;
  request: string;
  /** The current document, when revising. */
  current?: string;
  contextNames: string[];
}
export interface AiDraft { body: string; executionId: string; provider: 'fabric' | 'agent'; model: string | null }
export interface AiRefineRequest { projectId?: string; text: string; target: string; contextNames: string[] }
