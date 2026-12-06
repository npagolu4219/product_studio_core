/**
 * Turns a PRD from the Product Studio API (the JSON the Java/NestJS service stores in full_json) into the
 * plain-text document format the app's reader understands (see utils/artifact-doc.ts):
 *
 *   <title>
 *   Request: “<prompt>”
 *   ━━━━━━━━━━
 *   🎯 PROBLEM STATEMENT
 *   ━━━━━━━━━━
 *   body lines…
 *
 * Two input shapes exist, and both are handled the way the Java service's PrdDetails does:
 *  - flat (what's stored):  { title, concept_and_input, problemStatement, solution, personas: { items }, … }
 *  - envelope (raw agent):  { title, sections: { problemStatement, proposedSolution, targetUsers, … } }
 * Fields this file doesn't know are still shown, under their own heading, so nothing the agent wrote is lost.
 */

type Json = Record<string, unknown>;

const RULE = '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
const HANDLED = new Set([
  'title', 'concept_and_input', 'conceptAndInput', 'referenceId', 'sections',
  'problemStatement', 'solution', 'personas', 'userStories', 'functionalRequirements', 'nonFunctionalRequirements',
  'scope', 'successMetrics', 'dependenciesAndRisks', 'acceptanceCriteria'
]);

const isObj = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** One line of text: no newlines, no runs of spaces (two spaces would turn a line into a table column). */
function clean(v: unknown): string {
  if (v == null) return '';
  const s = typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : JSON.stringify(v);
  return s.replace(/[━─]{3,}/g, '').replace(/\s+/g, ' ').trim();
}

const str = (o: Json, ...keys: string[]): string => {
  for (const k of keys) {
    const v = clean(o[k]);
    if (v) return v;
  }
  return '';
};

const strings = (v: unknown): string[] => arr(v).map(clean).filter(Boolean);

/** "camelCase" / "snake_case" → "Camel case". */
function humanize(key: string): string {
  const words = key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Items in either `{ items: [...] }` or a bare array. */
const items = (v: unknown): Json[] => (Array.isArray(v) ? v : isObj(v) ? arr(v['items']) : []).filter(isObj);

/** Like PrdDetails.setSections: map the agent's envelope onto the stored (flat) field names. */
export function normalizePrd(raw: unknown): Json {
  if (!isObj(raw)) return {};
  const s = raw['sections'];
  if (!isObj(s)) return raw;
  return {
    ...raw,
    problemStatement: s['problemStatement'],
    solution: s['proposedSolution'] ?? s['solution'],
    personas: { items: arr(s['targetUsers'] ?? s['personas']) },
    userStories: { items: arr(s['userStories']) },
    functionalRequirements: s['functionalRequirements'],
    nonFunctionalRequirements: s['nonFunctionalRequirements'],
    scope: s['scope'],
    successMetrics: { items: arr(s['successMetrics']) },
    dependenciesAndRisks: s['dependenciesAndRisks'],
    acceptanceCriteria: { items: arr(s['acceptanceCriteria']) }
  };
}

class Writer {
  private readonly out: string[] = [];
  private body: string[] = [];
  private heading = '';

  section(icon: string, heading: string): this {
    this.flush();
    this.heading = `${icon} ${heading.toUpperCase()}`;
    return this;
  }
  para(text: string): this {
    if (text) this.body.push(text, '');
    return this;
  }
  /** A short label above an indented list (shown as a sub-heading). */
  list(label: string, values: string[]): this {
    if (!values.length) return this;
    this.body.push(label.replace(/[.!?:]+$/, ''));
    values.forEach(v => this.body.push(`  • ${v}`));
    this.body.push('');
    return this;
  }
  bullets(values: string[]): this {
    values.forEach(v => this.body.push(`  • ${v}`));
    if (values.length) this.body.push('');
    return this;
  }
  kv(key: string, value: string): this {
    if (value) this.body.push(`  ${key.slice(0, 30)} → ${value}`);
    return this;
  }
  raw(line: string): this {
    this.body.push(line);
    return this;
  }
  gap(): this {
    if (this.body.length && this.body[this.body.length - 1] !== '') this.body.push('');
    return this;
  }
  flush(): void {
    while (this.body.length && this.body[this.body.length - 1] === '') this.body.pop();
    if (this.heading && this.body.length) this.out.push(RULE, this.heading, RULE, ...this.body, '');
    this.body = [];
    this.heading = '';
  }
  text(): string {
    this.flush();
    return this.out.join('\n').trimEnd();
  }
}

/** "HIGH" / "MED" / "LOW" for the reader's risk badges. */
function level(v: string): 'HIGH' | 'MED' | 'LOW' | null {
  const t = v.toLowerCase();
  if (/high|critical|severe/.test(t)) return 'HIGH';
  if (/med|moderate/.test(t)) return 'MED';
  if (/low|minor/.test(t)) return 'LOW';
  return null;
}
const RISK_ICON = { HIGH: '🔴', MED: '🟡', LOW: '🟢' } as const;

/** MUST / SHOULD / COULD from a priority or tier word. */
function priority(v: string): 'MUST' | 'SHOULD' | 'COULD' | null {
  const t = v.toLowerCase().replace(/[\s_-]/g, '');
  if (/must|high|p0|p1|critical/.test(t)) return 'MUST';
  if (/should|medium|p2/.test(t)) return 'SHOULD';
  if (/could|nice|low|p3|optional/.test(t)) return 'COULD';
  return null;
}

/** An id the reader shows as a tag ("FR-01", "US-3"), or a generated one. */
function tag(id: string, prefix: string, n: number): string {
  const t = id.replace(/\s+/g, '');
  return /^[A-Z]{1,6}-\d+(\.\d+)?$/.test(t) ? t : `${prefix}-${String(n).padStart(2, '0')}`;
}

/** Any other value, shown generically: text as paragraphs, lists as bullets, objects as key → value. */
function writeAny(w: Writer, value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(v => {
      if (isObj(v)) {
        const parts = Object.entries(v).filter(([k, x]) => k !== 'referenceId' && clean(x)).map(([k, x]) => `${humanize(k)}: ${clean(x)}`);
        if (parts.length) w.raw(`  • ${parts.join('; ')}`);
      } else if (clean(v)) w.raw(`  • ${clean(v)}`);
    });
    w.gap();
  } else if (isObj(value)) {
    Object.entries(value).forEach(([k, v]) => {
      if (k === 'referenceId') return;
      if (Array.isArray(v) && v.every(x => !isObj(x))) w.list(humanize(k), strings(v));
      else w.kv(humanize(k), clean(v));
    });
    w.gap();
  } else {
    w.para(clean(value));
  }
}

/** The PRD as document text for the reader. `prompt` is the original request, shown above the sections. */
export function prdToDocument(raw: unknown, fallbackTitle: string, prompt?: string | null): string {
  const p = normalizePrd(raw);
  const w = new Writer();
  const title = clean(p['title']) || fallbackTitle;
  const head = [title];
  if (clean(prompt)) head.push(`Request: “${clean(prompt).replace(/[“”"]/g, '')}”`);
  head.push('');

  const concept = clean(p['concept_and_input'] ?? p['conceptAndInput']);
  if (concept) w.section('📋', 'Overview').para(concept);

  const problem = p['problemStatement'];
  if (isObj(problem)) {
    w.section('🎯', 'Problem statement').para(str(problem, 'summary', 'description', 'statement'));
    w.kv('Urgency', str(problem, 'urgency')).kv('Impact', str(problem, 'quantifiable_impact', 'quantifiableImpact', 'impact')).gap();
    w.list('Affected users', strings(problem['affected_users'] ?? problem['affectedUsers']));
  } else if (clean(problem)) w.section('🎯', 'Problem statement').para(clean(problem));

  const solution = p['solution'];
  if (isObj(solution)) {
    w.section('💡', 'Proposed solution').para(str(solution, 'approach', 'summary', 'description'));
    w.list('Key decisions', strings(solution['keyDecisions'])).list('Trade-offs', strings(solution['tradeOffs']));
  } else if (clean(solution)) w.section('💡', 'Proposed solution').para(clean(solution));

  const personas = items(p['personas']);
  if (personas.length) {
    w.section('👤', 'User personas');
    personas.forEach((x, i) => {
      const name = str(x, 'personaName', 'name') || `Persona ${i + 1}`;
      const role = str(x, 'role', 'description');
      w.raw(role ? `${name} · ${role}` : name);
      const goals = strings(x['goals']), pains = strings(x['painPoints']), habits = strings(x['behaviorPatterns']);
      if (goals.length) w.kv('Goals', goals.join('; '));
      if (pains.length) w.kv('Pain points', pains.join('; '));
      if (habits.length) w.kv('Behaviour', habits.join('; '));
      if (!goals.length && !pains.length && !habits.length) w.kv('Role', role || '—');
      w.gap();
    });
  }

  const stories = items(p['userStories']);
  if (stories.length) {
    w.section('📖', 'User stories');
    stories.forEach((x, i) => {
      const text = str(x, 'story', 'description') ||
        [str(x, 'role') && `As a ${str(x, 'role')}`, str(x, 'goal') && `I want ${str(x, 'goal')}`, str(x, 'benefit') && `so that ${str(x, 'benefit')}`].filter(Boolean).join(', ');
      const pr = priority(str(x, 'priority'));
      if (text) w.raw(`  ${tag(str(x, 'id'), 'US', i + 1)}  ${pr ? `[${pr}] ` : ''}${text}`);
    });
    w.gap();
  }

  const fr = p['functionalRequirements'];
  if (isObj(fr) || Array.isArray(fr)) {
    w.section('✅', 'Functional requirements');
    let n = 0;
    const tiers: [string, 'MUST' | 'SHOULD' | 'COULD'][] = [['mustHave', 'MUST'], ['shouldHave', 'SHOULD'], ['niceToHave', 'COULD']];
    const groups = isObj(fr) && tiers.some(([k]) => Array.isArray(fr[k])) ? tiers.map(([k, b]) => [arr(fr[k]), b] as const) : [[items(fr), null] as const];
    for (const [list, badge] of groups) {
      for (const x of list) {
        n++;
        const o = isObj(x) ? x : { description: x };
        const text = str(o, 'description', 'requirement', 'title', 'name');
        const b = badge ?? priority(str(o, 'priority', 'tier'));
        if (text) w.raw(`  ${tag(str(o, 'id'), 'FR', n)}  ${b ? `[${b}] ` : ''}${text}`);
      }
    }
    if (isObj(fr) && str(fr, 'description') && !n) w.raw(`  ${tag(str(fr, 'id'), 'FR', 1)}  ${str(fr, 'description')}`);
    w.gap();
  }

  const nfr = p['nonFunctionalRequirements'];
  if (isObj(nfr)) {
    w.section('🔒', 'Non-functional requirements');
    Object.entries(nfr).forEach(([k, v]) => { if (k !== 'referenceId') w.kv(humanize(k), clean(v)); });
  } else if (Array.isArray(nfr) && nfr.length) {
    w.section('🔒', 'Non-functional requirements');
    writeAny(w, nfr);
  }

  const scope = p['scope'];
  if (isObj(scope)) {
    w.section('📐', 'Scope')
      .list('In scope', strings(scope['inScope']))
      .list('Out of scope', strings(scope['outOfScope']))
      .list('Constraints', strings(scope['constraints']));
  }

  const metrics = items(p['successMetrics']);
  if (metrics.length) {
    w.section('📈', 'Success metrics');
    w.bullets(metrics.map(x => {
      const from = str(x, 'baseline'), to = str(x, 'target');
      const how = [str(x, 'measurementMethod'), str(x, 'timeline')].filter(Boolean).join(', ');
      return `${str(x, 'metric', 'name') || 'Metric'}${from || to ? `: ${from ? `${from} → ` : ''}${to}` : ''}${how ? ` (${how})` : ''}`;
    }));
  }

  const deps = p['dependenciesAndRisks'];
  if (isObj(deps)) {
    w.section('⚠️', 'Dependencies and risks').list('Dependencies', strings(deps['dependencies']));
    const risks = arr(deps['risks']).filter(isObj);
    if (!risks.length && str(deps, 'risk')) risks.push(deps);
    risks.forEach(r => {
      const lv = level(str(r, 'impact')) ?? level(str(r, 'likelihood')) ?? 'MED';
      const mitigation = str(r, 'mitigation');
      w.raw(`  ${RISK_ICON[lv]} ${lv} ${str(r, 'risk', 'description')}${mitigation ? `. Mitigation: ${mitigation}` : ''}`);
    });
    w.gap();
  }

  const ac = items(p['acceptanceCriteria']);
  if (ac.length) {
    w.section('🧪', 'Acceptance criteria');
    ac.forEach((x, i) => {
      const scenario = str(x, 'scenario', 'criterion', 'description');
      const given = str(x, 'given'), when = str(x, 'when'), then = strings(x['then']);
      if (!given && !when && !then.length) {
        if (scenario) w.raw(`  ${tag(str(x, 'id'), 'AC', i + 1)}  ${scenario}`);
        return;
      }
      w.raw(`${tag(str(x, 'id'), 'AC', i + 1)} · ${(scenario || 'Scenario').replace(/[.!?]+$/, '')}`);
      w.kv('Given', given).kv('When', when);
      then.forEach((t, k) => w.raw(k === 0 ? `  Then → ${t}` : `        → ${t}`));
      w.gap();
    });
  }

  // Anything else the agent produced.
  Object.entries(p)
    .filter(([k, v]) => !HANDLED.has(k) && clean(v))
    .forEach(([k, v]) => {
      w.section('📎', humanize(k));
      writeAny(w, v);
    });

  const body = w.text();
  return `${head.join('\n')}\n${body || `${RULE}\n📋 DOCUMENT\n${RULE}\nThis PRD has no content yet.`}`;
}
