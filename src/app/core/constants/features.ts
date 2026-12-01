/**
 * Feature switches for areas that are built but hidden for now. Turning one off removes its entry points
 * (left nav, search, prompt bar); the routes and code stay, so setting it back to true restores it.
 */
export const FEATURES = {
  /** Agent Catalog page in the nav, and the Agents picker and agent chip in the chat prompt bar. */
  agentCatalog: false,
  pmBuddy: false,
  repository: false,
  backgroundJobs: false,
  analytics: false
} as const;
