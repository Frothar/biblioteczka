/** A single search hit shown in the catalog. */
export interface BookSummary {
  /** Open Library work id, e.g. `OL82563W`. */
  key: string;
  title: string;
  authors: string[];
  coverId: number | null;
  firstPublishYear: number | null;
  editionCount: number;
}

export interface SearchResult {
  query: string;
  page: number;
  pageSize: number;
  total: number;
  books: BookSummary[];
}

/** Full information about a work shown on the details page. */
export interface BookDetails {
  key: string;
  title: string;
  authors: string[];
  description: string | null;
  subjects: string[];
  coverId: number | null;
  firstPublishDate: string | null;
}

// --- Open Library JSON contracts (only the fields the app reads) ---

export interface OpenLibrarySearchDoc {
  key: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  edition_count?: number;
}

export interface OpenLibrarySearchResponse {
  numFound: number;
  start: number;
  docs: OpenLibrarySearchDoc[];
}

export type OpenLibraryText = string | { type?: string; value: string };

export interface OpenLibraryWork {
  key: string;
  title?: string;
  description?: OpenLibraryText;
  subjects?: string[];
  covers?: number[];
  first_publish_date?: string;
  authors?: { author?: { key: string } }[];
}

export interface OpenLibraryAuthor {
  key: string;
  name?: string;
  personal_name?: string;
}
