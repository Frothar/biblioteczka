import {
  HttpClient,
  type HttpErrorResponse,
  type HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../logic/dates';
import type { Loan, NewLoan } from '../models/loan';
import { LOANS_API_URL } from '../services/loans-api';
import { loansMockBackendInterceptor } from './loans-mock-backend.interceptor';
import { LOANS_DB_STORAGE_KEY } from './loans-mock-database';
import { MOCK_API_LATENCY_MS, MockApiSettings } from './mock-api-settings';

const NEW_LOAN: NewLoan = {
  bookKey: 'OL109524W',
  bookTitle: 'Solaris',
  borrower: 'Ola Nowak',
  dueDate: addDays(todayIso(), 7),
};

describe('Loans mock REST API', () => {
  let http: HttpClient;

  beforeEach(() => {
    localStorage.removeItem(LOANS_DB_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([loansMockBackendInterceptor])),
        provideHttpClientTesting(),
        { provide: MOCK_API_LATENCY_MS, useValue: 0 },
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.removeItem(LOANS_DB_STORAGE_KEY);
  });

  function post(body: unknown): Promise<HttpResponse<Loan>> {
    return firstValueFrom(http.post<Loan>(LOANS_API_URL, body, { observe: 'response' }));
  }

  async function errorOf(request: Promise<unknown>): Promise<HttpErrorResponse> {
    try {
      await request;
    } catch (error) {
      return error as HttpErrorResponse;
    }
    throw new Error('Expected the request to fail');
  }

  it('POST creates a loan (201 + Location) and GET lists it (200)', async () => {
    const created = await post(NEW_LOAN);
    expect(created.status).toBe(201);
    expect(created.headers.get('Location')).toBe(`/api/loans/${created.body?.id}`);
    expect(created.body).toMatchObject({ borrower: 'Ola Nowak', returnedAt: null });

    const list = await firstValueFrom(http.get<Loan[]>(LOANS_API_URL, { observe: 'response' }));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it('POST validates the body (400) and blocks lending the same book twice (409)', async () => {
    const invalid = await errorOf(post({ ...NEW_LOAN, borrower: ' ' }));
    expect(invalid.status).toBe(400);
    expect(invalid.error.message).toContain('2–80 znaków');

    const past = await errorOf(post({ ...NEW_LOAN, dueDate: addDays(todayIso(), -1) }));
    expect(past.status).toBe(400);

    await post(NEW_LOAN);
    const conflict = await errorOf(post(NEW_LOAN));
    expect(conflict.status).toBe(409);
  });

  it('PATCH marks a loan as returned (200), then refuses a second return (409)', async () => {
    const { body } = await post(NEW_LOAN);
    const url = `${LOANS_API_URL}/${body?.id}`;

    const returned = await firstValueFrom(http.patch<Loan>(url, { returned: true }));
    expect(returned.returnedAt).toBe(todayIso());

    const again = await errorOf(firstValueFrom(http.patch(url, { returned: true })));
    expect(again.status).toBe(409);
  });

  it('DELETE removes a loan (204) and unknown ids give 404', async () => {
    const { body } = await post(NEW_LOAN);
    const url = `${LOANS_API_URL}/${body?.id}`;

    const deleted = await firstValueFrom(http.delete(url, { observe: 'response' }));
    expect(deleted.status).toBe(204);

    const missing = await errorOf(firstValueFrom(http.delete(url)));
    expect(missing.status).toBe(404);
  });

  it('keeps data between "server restarts" (localStorage) and can simulate an outage (503)', async () => {
    await post(NEW_LOAN);
    expect(JSON.parse(localStorage.getItem(LOANS_DB_STORAGE_KEY) ?? '[]')).toHaveLength(1);

    TestBed.inject(MockApiSettings).outage.set(true);
    const outage = await errorOf(firstValueFrom(http.get(LOANS_API_URL)));
    expect(outage.status).toBe(503);
  });

  it('lets other requests through to the network', () => {
    http.get('https://openlibrary.org/search.json').subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne('https://openlibrary.org/search.json')
      .flush({ numFound: 0, start: 0, docs: [] });
  });
});
