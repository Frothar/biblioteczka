import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { loansMockBackendInterceptor } from './mock-api/loans-mock-backend.interceptor';
import { MOCK_API_LATENCY_MS } from './mock-api/mock-api-settings';
import { DEMO_BOOKS } from './models/demo-books';
import { SHELF_STORAGE_KEY } from './services/shelf-store';

const isOpenLibrary = (url: string) => url.startsWith('https://openlibrary.org/');

describe('Routing integration', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        // Same HTTP setup as the app: the loans mock answers /api/loans locally.
        provideHttpClient(withInterceptors([loansMockBackendInterceptor])),
        provideHttpClientTesting(),
        { provide: MOCK_API_LATENCY_MS, useValue: 0 },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    http.verify({ ignoreCancelled: true });
    localStorage.clear();
  });

  it('redirects / to the catalog without calling the API', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(router.url).toBe('/katalog');
    expect(harness.routeNativeElement?.textContent).toContain('Katalog książek');
    http.expectNone((r) => isOpenLibrary(r.url));
  });

  it('searches Open Library based on the ?q= query parameter', async () => {
    const harness = await RouterTestingHarness.create('/katalog?q=lem');
    const request = http.expectOne((r) => r.url === 'https://openlibrary.org/search.json');
    expect(request.request.params.get('q')).toBe('lem');
    request.flush({
      numFound: 1,
      start: 0,
      docs: [{ key: '/works/OL109524W', title: 'Solaris', author_name: ['Stanisław Lem'] }],
    });
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelectorAll('app-book-card')).toHaveLength(1);
    expect(harness.routeNativeElement?.textContent).toContain('Znaleziono 1 wyników');
  });

  it('the guard sends malformed book ids to 404 before any request', async () => {
    const harness = await RouterTestingHarness.create('/katalog/nie-ma-takiej');
    expect(harness.routeNativeElement?.textContent).toContain('404');
    http.expectNone((r) => isOpenLibrary(r.url));
  });

  it('a valid book id loads the details page from /works/{id}.json', async () => {
    const harness = await RouterTestingHarness.create('/katalog/OL109524W');
    http.expectOne('https://openlibrary.org/works/OL109524W.json').flush({
      key: '/works/OL109524W',
      title: 'Solaris',
    });
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Solaris');
  });

  it('the shelf view shows books restored from localStorage', async () => {
    localStorage.setItem(
      SHELF_STORAGE_KEY,
      JSON.stringify(
        DEMO_BOOKS.slice(0, 2).map((book) => ({
          ...book,
          rating: null,
          notes: '',
          addedAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-01T10:00:00.000Z',
        })),
      ),
    );
    const harness = await RouterTestingHarness.create('/polka');
    expect(harness.routeNativeElement?.querySelectorAll('app-shelf-item')).toHaveLength(2);
  });

  it('unknown addresses show the 404 page', async () => {
    const harness = await RouterTestingHarness.create('/takiej-strony-nie-ma');
    expect(router.url).toBe('/takiej-strony-nie-ma');
    expect(harness.routeNativeElement?.textContent).toContain('Nie znaleziono strony');
  });
});
