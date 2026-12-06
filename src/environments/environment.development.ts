import type { AppEnvironment } from './environment.model';

/** Local development (`ng serve`). Run the API with `npm run start:dev` in product_studio_nest_api. */
export const environment: AppEnvironment = {
  production: false,
  productApi: {
    baseUrl: 'http://localhost:8041',
    // null = the API's default dev user (the one its seed data belongs to). Set an email to act as someone else.
    devUserEmail: null
  }
};
