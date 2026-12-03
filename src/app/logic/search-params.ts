import type { ParamMap, Params } from '@angular/router';

export const MIN_QUERY_LENGTH = 2;
/** Open Library gets slow for deep offsets, so paging is capped. */
export const MAX_PAGES = 50;

export interface SearchParams {
  query: string;
  page: number;
}

/** Reads `?q=...&strona=...` from the URL, the single source of truth for the catalog. */
export function readSearchParams(params: ParamMap): SearchParams {
  const page = Number.parseInt(params.get('strona') ?? '', 10);
  return {
    query: (params.get('q') ?? '').trim(),
    page: Number.isFinite(page) ? Math.min(Math.max(page, 1), MAX_PAGES) : 1,
  };
}

export function toQueryParams({ query, page }: SearchParams): Params {
  return { q: query || null, strona: page > 1 ? page : null };
}

export function sameSearch(a: SearchParams, b: SearchParams): boolean {
  return a.query === b.query && a.page === b.page;
}

export function totalPages(total: number, pageSize: number): number {
  return Math.min(Math.ceil(total / pageSize), MAX_PAGES);
}
