/**
 * Signed-in user shown in the shell and greeting. A mock in local mode; with the API, StudioBootstrapService
 * fills it in from the server before the first screen (the object is updated in place, so every reference sees it).
 */
export const CURRENT_USER: { name: string; firstName: string; initials: string; role: string; email?: string } = {
  name: 'Pramod',
  firstName: 'Pramod',
  initials: 'P',
  role: 'Product Manager'
};
