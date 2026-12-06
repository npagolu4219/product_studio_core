import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

/**
 * Local development only: tells the API who you are (X-Dev-User-Email) when environment.productApi.devUserEmail
 * is set. Only touches requests to the Product Studio API. Real sign-in replaces this once the API supports it.
 */
export const devUserInterceptor: HttpInterceptorFn = (req, next) => {
  const { baseUrl, devUserEmail } = environment.productApi;
  if (!baseUrl || !devUserEmail || environment.production || !req.url.startsWith(baseUrl)) return next(req);
  return next(req.clone({ setHeaders: { 'X-Dev-User-Email': devUserEmail } }));
};
