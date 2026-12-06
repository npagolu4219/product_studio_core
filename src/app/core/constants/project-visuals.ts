/** Shared project identity visuals (gradient + initials) used by the Projects page, Home and the chat list. */
export const PROJECT_COLORS = [
  'linear-gradient(135deg,#7C3AED,#2563EB)',
  'linear-gradient(135deg,#059669,#0284C7)',
  'linear-gradient(135deg,#D97706,#DC2626)',
  'linear-gradient(135deg,#E25292,#7C3AED)',
  'linear-gradient(135deg,#2563EB,#059669)',
  'linear-gradient(135deg,#0284C7,#7C3AED)',
  'linear-gradient(135deg,#DC2626,#E25292)'
];

const GRADIENT_POOL = PROJECT_COLORS;
const FIXED: Record<string, number> = { p1: 0, p2: 1, p3: 2, p4: 3, p5: 4 };

/** Colours picked for a project (New project → colour button). Persisted, so the choice shows everywhere. */
const COLOR_KEY = 'psc.project.colors';
const chosen: Record<string, number> = (() => {
  try { return JSON.parse(localStorage.getItem(COLOR_KEY) || '{}') ?? {}; } catch { return {}; }
})();

/** With the API, a picked colour is also saved on the project (registered by PscMockDataService). */
let colorSync: ((id: string, colorIndex: number) => void) | null = null;
export function registerProjectColorSync(fn: (id: string, colorIndex: number) => void): void {
  colorSync = fn;
}

export function setProjectColor(id: string, colorIndex: number): void {
  chosen[id] = colorIndex;
  try { localStorage.setItem(COLOR_KEY, JSON.stringify(chosen)); } catch { /* keep in memory only */ }
  colorSync?.(id, colorIndex);
}

/** Colours from the server (API mode, at start). Not sent back. */
export function applyProjectColors(colors: Record<string, number>): void {
  Object.assign(chosen, colors);
}

/** Stable gradient per project: seeded projects keep their colour; new ones cycle through the pool. */
export function projectGradient(id: string, _index = 0): string {
  const picked = chosen[id];
  if (picked !== undefined && GRADIENT_POOL[picked]) return GRADIENT_POOL[picked];
  const fixed = FIXED[id];
  if (fixed !== undefined) return GRADIENT_POOL[fixed];
  // Hash the id so a project has the same colour everywhere (cards, chips, chat list).
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENT_POOL[h % GRADIENT_POOL.length];
}

export function initials(name: string): string {
  return name.replace(/^Dr\.\s*/, '').split(/\s+/).map(n => n[0]).join('').toUpperCase().slice(0, 2);
}
