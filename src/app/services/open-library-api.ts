import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, type Observable, of, switchMap, timeout } from 'rxjs';
import { authorKeys, mapSearchResponse, mapWork } from '../logic/book-mappers';
import type {
  BookDetails,
  OpenLibraryAuthor,
  OpenLibrarySearchResponse,
  OpenLibraryWork,
  SearchResult,
} from '../models/book';

export const OPEN_LIBRARY_URL = 'https://openlibrary.org';
export const SEARCH_PAGE_SIZE = 12;
export const REQUEST_TIMEOUT_MS = 15_000;
const SEARCH_FIELDS = 'key,title,author_name,cover_i,first_publish_year,edition_count';

/** Client of the public Open Library REST API (no API key required). */
@Injectable({ providedIn: 'root' })
export class OpenLibraryApi {
  private readonly http = inject(HttpClient);

  /** `GET /search.json` - full-text search in titles and authors. */
  searchBooks(query: string, page = 1): Observable<SearchResult> {
    const params = {
      q: query,
      page,
      limit: SEARCH_PAGE_SIZE,
      fields: SEARCH_FIELDS,
      lang: 'pl',
    };
    return this.http
      .get<OpenLibrarySearchResponse>(`${OPEN_LIBRARY_URL}/search.json`, { params })
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        map((response) => mapSearchResponse(response, query, page, SEARCH_PAGE_SIZE)),
      );
  }

  /** `GET /works/{id}.json` - a single work (book) with its description. */
  getWork(workId: string): Observable<OpenLibraryWork> {
    return this.http
      .get<OpenLibraryWork>(`${OPEN_LIBRARY_URL}/works/${encodeURIComponent(workId)}.json`)
      .pipe(timeout(REQUEST_TIMEOUT_MS));
  }

  /** `GET /authors/{id}.json` - author record, used to show names on the details page. */
  getAuthorName(authorId: string): Observable<string | null> {
    return this.http
      .get<OpenLibraryAuthor>(`${OPEN_LIBRARY_URL}/authors/${encodeURIComponent(authorId)}.json`)
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        map((author) => author.name ?? author.personal_name ?? null),
      );
  }

  /** Work + author names. A failed author lookup does not fail the whole page. */
  getBookDetails(workId: string): Observable<BookDetails> {
    return this.getWork(workId).pipe(
      switchMap((work) => {
        const keys = authorKeys(work);
        if (!keys.length) return of(mapWork(work, []));
        const names = keys.map((key) => this.getAuthorName(key).pipe(catchError(() => of(null))));
        return forkJoin(names).pipe(
          map((list) =>
            mapWork(
              work,
              list.filter((name): name is string => !!name),
            ),
          ),
        );
      }),
    );
  }
}
