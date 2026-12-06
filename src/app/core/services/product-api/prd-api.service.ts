import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError, timeout } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiErrorBody, ApiHealth, PrdRevision, PrdSummary } from './prd-api.models';

const REQUEST_TIMEOUT_MS = 15_000;

/** A failed API call, with a message fit to show people. */
export class ProductApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/**
 * Client for the PRD endpoints of the Product Studio API. The base URL comes from the environment file;
 * when it's null the API isn't part of this build and `enabled` is false.
 */
@Injectable({ providedIn: 'root' })
export class PrdApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = environment.productApi.baseUrl?.replace(/\/+$/, '') ?? null;
  readonly enabled = !!this.baseUrl;

  /** Your PRDs that have content, newest first. */
  list(): Observable<PrdSummary[]> {
    return this.get<PrdSummary[]>('/api/product/prd/getAll');
  }

  /** The stored PRD JSON. */
  document(referenceId: number): Observable<unknown> {
    return this.get<unknown>(`/api/product/prd/${referenceId}`);
  }

  /** Saved versions, newest first. */
  history(referenceId: number): Observable<PrdRevision[]> {
    return this.get<PrdRevision[]>(`/api/product/prd/history/${referenceId}`);
  }

  health(): Observable<ApiHealth> {
    return this.get<ApiHealth>('/api/product/health');
  }

  private get<T>(path: string): Observable<T> {
    if (!this.baseUrl) return throwError(() => new ProductApiError('The PRD service isn’t configured for this build.', 0));
    return this.http.get<T>(`${this.baseUrl}${path}`).pipe(
      timeout(REQUEST_TIMEOUT_MS),
      catchError(err => throwError(() => this.toError(err)))
    );
  }

  private toError(err: unknown): ProductApiError {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return new ProductApiError(`Can’t reach the PRD service at ${this.baseUrl}. Check that it’s running.`, 0);
      const body = err.error as Partial<ApiErrorBody> | null;
      return new ProductApiError(body?.message || `The PRD service answered ${err.status} ${err.statusText}.`, err.status);
    }
    if (err instanceof Error && err.name === 'TimeoutError') return new ProductApiError('The PRD service took too long to answer.', 0);
    return new ProductApiError('Something went wrong talking to the PRD service.', 0);
  }
}
