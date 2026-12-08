/**
 * Feature switches for areas that are built but hidden for now. Turning one off removes its entry points
 * (left nav, search, prompt bar); the routes and code stay, so setting it back to true restores it.
 */
export const FEATURES = {
  /** Agent Catalog page in the nav, and the Agents picker and agent chip in the chat prompt bar. */
  agentCatalog: false,
  /** Guided mode in project chats (the AI asks questions one at a time). Off: the switch is greyed out and chats are free conversation. */
  guidedMode: false,
  pmBuddy: false,
  repository: false,
  backgroundJobs: false,
  analytics: false
} as const;
