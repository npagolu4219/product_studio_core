import { AiMessage } from '../models/psc.models';

/**
 * Guided mode: right after a project is created, the AI gets to know it by asking one question at a time.
 * Answers go into the project brief, which every chat in the project uses, so nobody has to repeat them.
 * Ids match the clarifying-question ids (audience, outcome, scope, timeline, constraints) so documents
 * drafted later skip the questions the brief already answers.
 */
export type ChatMode = 'guided' | 'chat';

export interface InterviewQuestion {
  id: string;
  /** Short name used in the brief ("Users: Consumers (B2C)"). */
  label: string;
  text: string;
  hint?: string;
  options: string[];
  /** Several answers allowed. */
  multi?: boolean;
}

/** A question the AI asked in the chat, kept on its message. */
export interface InterviewAsk {
  questionId: string;
  text: string;
  hint?: string;
  options: string[];
  multi?: boolean;
  /** Position in the interview (1-based) and its length. */
  index: number;
  total: number;
  /** open = waiting for an answer; paused = the chat moved on (Chat mode, or an aside) before it was answered. */
  status: 'open' | 'answered' | 'skipped' | 'paused';
  answer?: string;
}

/** A follow-up action offered when the interview is finished. */
export interface NextStep {
  label: string;
  artifactId: string;
  icon: string;
}

export const PROJECT_INTERVIEW: InterviewQuestion[] = [
  { id: 'problem', label: 'Problem', text: 'What problem is this project solving?', hint: 'In a sentence or two',
    options: ['Users can’t do something today', 'A process is slow or manual', 'Users drop off or churn', 'Customers keep asking for it'] },
  { id: 'audience', label: 'Users', text: 'Who is it for?', hint: 'Pick all that apply',
    options: ['Consumers (B2C)', 'Small businesses', 'Enterprise customers', 'Internal teams'], multi: true },
  { id: 'outcome', label: 'Main outcome', text: 'What outcome matters most?',
    options: ['Increase conversion', 'Grow adoption / engagement', 'Reduce cost or effort', 'Improve retention', 'Meet compliance'] },
  { id: 'metric', label: 'Success measure', text: 'How will you know it worked?', hint: 'The number you’d check first',
    options: ['Conversion rate', 'Active users', 'Time saved', 'Revenue', 'NPS / CSAT'] },
  { id: 'scope', label: 'First release', text: 'What should the first release cover?',
    options: ['MVP only', 'MVP + quick wins', 'Full feature set'] },
  { id: 'timeline', label: 'Timeline', text: 'What’s the timeline?',
    options: ['This sprint', 'This quarter', 'Next quarter', 'No fixed date'] },
  { id: 'constraints', label: 'Constraints', text: 'Any constraints I should respect?', hint: 'Pick all that apply',
    options: ['Fixed deadline', 'Limited engineering capacity', 'Regulatory / compliance', 'Must reuse existing platform', 'None'], multi: true }
];

export const INTERVIEW_NEXT_STEPS: NextStep[] = [
  { label: 'Draft a PRD', artifactId: 'prd', icon: 'file-text' },
  { label: 'Build a roadmap', artifactId: 'roadmap', icon: 'map' },
  { label: 'Set goals', artifactId: 'goal', icon: 'target' }
];

export function interviewQuestion(id: string): InterviewQuestion | undefined {
  return PROJECT_INTERVIEW.find(q => q.id === id);
}

export function interviewOf(m: AiMessage | null | undefined): InterviewAsk | undefined {
  return (m?.metadata?.['interview'] as InterviewAsk | undefined) ?? undefined;
}

export function nextStepsOf(m: AiMessage | null | undefined): NextStep[] {
  return (m?.metadata?.['nextSteps'] as NextStep[] | undefined) ?? [];
}

/** A typed message that reads as a question to the AI rather than an answer ("What does MVP mean here?"). */
export function looksLikeQuestion(text: string): boolean {
  const t = text.trim();
  return t.endsWith('?') && /^(what|why|how|which|who|when|where|can|could|should|would|is|are|do|does|did|will)\b/i.test(t);
}
