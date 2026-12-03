import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BookDetails, SearchResult } from '../models/book';
import { OpenLibraryApi, SEARCH_PAGE_SIZE } from './open-library-api';

describe('OpenLibraryApi', () => {
  let http: HttpTestingController;
  let api: OpenLibraryApi;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(OpenLibraryApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('GET /search.json sends the query and page and maps the result', () => {
    let result: SearchResult | undefined;
    api.searchBooks('sapkowski', 2).subscribe((value) => (result = value));

    const request = http.expectOne((r) => r.url === 'https://openlibrary.org/search.json');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('q')).toBe('sapkowski');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('limit')).toBe(String(SEARCH_PAGE_SIZE));
    request.flush({
      numFound: 198,
      start: 12,
      docs: [{ key: '/works/OL2577482W', title: 'Ostatnie życzenie', cover_i: 7360819 }],
    });

    expect(result?.total).toBe(198);
    expect(result?.page).toBe(2);
    expect(result?.books[0]).toMatchObject({ key: 'OL2577482W', coverId: 7360819 });
  });

  it('GET /works/{id}.json and /authors/{id}.json build the details view', () => {
    let details: BookDetails | undefined;
    api.getBookDetails('OL109524W').subscribe((value) => (details = value));

    http.expectOne('https://openlibrary.org/works/OL109524W.json').flush({
      key: '/works/OL109524W',
      title: 'Solaris',
      description: { type: '/type/text', value: 'Ocean myśli.' },
      authors: [{ author: { key: '/authors/OL1A' } }, { author: { key: '/authors/OL2A' } }],
    });
    http.expectOne('https://openlibrary.org/authors/OL1A.json').flush({
      key: '/authors/OL1A',
      name: 'Stanisław Lem',
    });
    // A failing author lookup must not break the whole page.
    http
      .expectOne('https://openlibrary.org/authors/OL2A.json')
      .flush('gone', { status: 404, statusText: 'Not Found' });

    expect(details).toMatchObject({
      key: 'OL109524W',
      title: 'Solaris',
      description: 'Ocean myśli.',
      authors: ['Stanisław Lem'],
    });
  });

  it('passes HTTP errors of the main request to the caller', () => {
    let status: number | undefined;
    api.getBookDetails('OL1W').subscribe({ error: (error) => (status = error.status) });
    http
      .expectOne('https://openlibrary.org/works/OL1W.json')
      .flush('down', { status: 503, statusText: 'Service Unavailable' });
    expect(status).toBe(503);
  });
});
