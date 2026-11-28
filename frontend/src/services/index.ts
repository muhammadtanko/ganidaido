/**
 * Service layer entry point — the ONLY place that decides mock vs real API.
 *
 *   VITE_USE_MOCK=true  (default) → services/mock  (in-browser backend, demo data)
 *   VITE_USE_MOCK=false           → services/http.ts (REST calls to VITE_API_BASE_URL)
 *
 * Both implement the `Api` interface in services/contract.ts. App code imports
 * `api` from here and never touches src/data/mock directly.
 */
import type { Api } from './contract';
import { mockApi, resetMockData } from './mock';
import { httpApi } from './http';

export const IS_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

export const api: Api = IS_MOCK ? mockApi : httpApi;

export type { Api, AuditQuery } from './contract';
export { ApiError, isApiError, errorMessage } from './errors';

/** Demo builds only: wipe local changes and restore the sample data. */
export async function resetDemoData() {
  if (!IS_MOCK) throw new Error('Demo reset is only available with the mock backend.');
  await resetMockData();
}
