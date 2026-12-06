/** Shape of the environment files (kept separate so the file swap in angular.json can't create an import cycle). */
export interface AppEnvironment {
  production: boolean;
  productApi: {
    /** Base URL of the Product Studio NestJS API, without a trailing slash. null = no API in this build. */
    baseUrl: string | null;
    /** Dev-only identity header (X-Dev-User-Email). Never set in production: the API refuses dev auth there. */
    devUserEmail: string | null;
  };
}
