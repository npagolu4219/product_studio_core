/** Response shapes of the Product Studio API (product_studio_nest_api), same as the Java service's. */

/** GET /api/product/prd/getAll item. */
export interface PrdSummary {
  referenceId: number;
  promptTitle: string | null;
  promptDescription: string | null;
  type: 'PRD_DOC';
  /** Local date-time without zone, e.g. "2026-12-04T09:58:12.12345". */
  createdAt: string;
}

/** GET /api/product/prd/history/:referenceId item. */
export interface PrdRevision {
  id: number;
  artifactType: string;
  referenceId: number;
  version: number;
  /** The saved PRD JSON, or raw text when it isn't JSON. */
  revision: unknown;
  createdBy: string;
  createdAt: string;
  executionId: string | null;
}

/** Error body for every non-2xx response. */
export interface ApiErrorBody {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

/** GET /api/product/health. */
export interface ApiHealth {
  status: 'UP';
  service: string;
  timestamp: string;
  database: 'UP';
}
