import type {
  BookDetails,
  BookSummary,
  OpenLibrarySearchDoc,
  OpenLibrarySearchResponse,
  OpenLibraryText,
  OpenLibraryWork,
  SearchResult,
} from '../models/book';
import type { ShelfBook } from '../models/shelf';

export const COVERS_URL = 'https://covers.openlibrary.org/b/id';
export const WORK_ID_PATTERN = /^OL\d+W$/;
export const UNTITLED = 'Bez tytułu';
const MAX_SUBJECTS = 12;

export type CoverSize = 'S' | 'M' | 'L';

/** `default=false` makes the cover service answer 404 instead of a blank image. */
export function coverUrl(coverId: number, size: CoverSize): string {
  return `${COVERS_URL}/${coverId}-${size}.jpg?default=false`;
}

/** `/works/OL82563W` -> `OL82563W` */
export function workIdFromKey(key: string): string {
  return key.split('/').pop() ?? key;
}

export function isWorkId(value: string | null | undefined): value is string {
  return !!value && WORK_ID_PATTERN.test(value);
}

export function mapSearchDoc(doc: OpenLibrarySearchDoc): BookSummary {
  return {
    key: workIdFromKey(doc.key),
    title: doc.title?.trim() || UNTITLED,
    authors: doc.author_name ?? [],
    coverId: doc.cover_i ?? null,
    firstPublishYear: doc.first_publish_year ?? null,
    editionCount: doc.edition_count ?? 0,
  };
}

export function mapSearchResponse(
  response: OpenLibrarySearchResponse,
  query: string,
  page: number,
  pageSize: number,
): SearchResult {
  return {
    query,
    page,
    pageSize,
    total: response.numFound,
    books: response.docs.map(mapSearchDoc),
  };
}

export function readText(text: OpenLibraryText | undefined): string | null {
  if (!text) return null;
  return typeof text === 'string' ? text : text.value;
}

/**
 * Open Library descriptions are community-written Markdown. Drop reference-style
 * link definitions, "source" footnotes and separator lines so plain text remains.
 */
export function cleanDescription(text: string | null): string | null {
  if (!text) return null;
  const cleaned = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*\[\d+\]:\s*\S+/.test(line) && !/^\s*-{3,}\s*$/.test(line))
    .join('\n')
    .replace(/\(\[[^\]]*\]\[\d+\]\)/g, '')
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1')
    .replace(/\[([^\]]+)\]\((?:https?:)?[^)]+\)/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned || null;
}

export function mapWork(work: OpenLibraryWork, authors: string[]): BookDetails {
  // Machine tags such as "nyt:mass-market-paperback=2015-07-05" are not useful to readers.
  const subjects = [...new Set((work.subjects ?? []).map((subject) => subject.trim()))].filter(
    (subject) => subject && !/[:=]/.test(subject),
  );
  return {
    key: workIdFromKey(work.key),
    title: work.title?.trim() || UNTITLED,
    authors,
    description: cleanDescription(readText(work.description)),
    subjects: subjects.slice(0, MAX_SUBJECTS),
    coverId: work.covers?.find((id) => id > 0) ?? null,
    firstPublishDate: work.first_publish_date ?? null,
  };
}

export function authorKeys(work: OpenLibraryWork, limit = 3): string[] {
  return (work.authors ?? [])
    .map((entry) => entry.author?.key)
    .filter((key): key is string => !!key)
    .map(workIdFromKey)
    .slice(0, limit);
}

export function formatAuthors(authors: readonly string[]): string {
  return authors.length ? authors.join(', ') : 'Autor nieznany';
}

/** First four-digit year in a free-form date such as "June 1993". */
export function yearFrom(date: string | null): number | null {
  const match = date?.match(/\b(\d{4})\b/);
  return match ? Number(match[1]) : null;
}

export function toShelfBook(details: BookDetails): ShelfBook {
  return {
    key: details.key,
    title: details.title,
    authors: details.authors,
    coverId: details.coverId,
    firstPublishYear: yearFrom(details.firstPublishDate),
  };
}
