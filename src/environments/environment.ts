import type { AppEnvironment } from './environment.model';

/**
 * Production build settings (`ng build`). `ng serve` swaps in environment.development.ts (see angular.json).
 */
export const environment: AppEnvironment = {
  production: true,
  productApi: {
    // null = no API in this build: the Repository says the PRD service isn't connected instead of calling it.
    // Set it to the deployed API (for example the Vercel URL) before a production build.
    baseUrl: null,
    devUserEmail: null
  }
};
