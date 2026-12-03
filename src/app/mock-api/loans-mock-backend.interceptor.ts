import {
  HttpErrorResponse,
  HttpHeaders,
  type HttpInterceptorFn,
  type HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { mergeMap, of, throwError, timer } from 'rxjs';
import { isWorkId } from '../logic/book-mappers';
import { isValidIsoDate, todayIso } from '../logic/dates';
import type { ApiErrorBody, Loan, NewLoan } from '../models/loan';
import { LoansMockDatabase } from './loans-mock-database';
import { MOCK_API_LATENCY_MS, MockApiSettings } from './mock-api-settings';

const LOANS_PATH = /^\/?api\/loans(?:\/([^/]+))?\/?$/;
const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  503: 'Service Unavailable',
};

type MockResult = HttpResponse<unknown> | HttpErrorResponse;

function pathOf(url: string): string {
  return url.split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/, '');
}

export function isLoansApiUrl(url: string): boolean {
  return LOANS_PATH.test(pathOf(url));
}

function ok(request: HttpRequest<unknown>, status: number, body: unknown, headers?: HttpHeaders) {
  return new HttpResponse({
    status,
    statusText: STATUS_TEXT[status],
    body,
    headers,
    url: request.url,
  });
}

function fail(
  request: HttpRequest<unknown>,
  status: number,
  message: string,
  headers?: HttpHeaders,
) {
  const error: ApiErrorBody = { message };
  return new HttpErrorResponse({
    status,
    statusText: STATUS_TEXT[status],
    error,
    headers,
    url: request.url,
  });
}

function validateNewLoan(body: unknown, today: string): string | null {
  if (!body || typeof body !== 'object') return 'Brak danych wypożyczenia w treści żądania.';
  const loan = body as Partial<NewLoan>;
  if (!isWorkId(loan.bookKey)) return 'Nieprawidłowy identyfikator książki.';
  if (typeof loan.bookTitle !== 'string' || !loan.bookTitle.trim()) return 'Brak tytułu książki.';
  const borrower = typeof loan.borrower === 'string' ? loan.borrower.trim() : '';
  if (borrower.length < 2 || borrower.length > 80) {
    return 'Podaj, komu pożyczasz książkę (2–80 znaków).';
  }
  if (!isValidIsoDate(loan.dueDate)) return 'Termin zwrotu musi być poprawną datą.';
  if (loan.dueDate < today) return 'Termin zwrotu nie może być wcześniejszy niż dzisiaj.';
  return null;
}

function sortForList(loans: Loan[]): Loan[] {
  return [...loans].sort((a, b) => {
    if ((a.returnedAt === null) !== (b.returnedAt === null)) return a.returnedAt === null ? -1 : 1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

/**
 * Pure request handler of the mocked REST API. It plays the role of a server:
 * routes by method and path, validates input and answers with proper status codes.
 */
export function handleLoansRequest(
  request: HttpRequest<unknown>,
  db: LoansMockDatabase,
  today: string,
): MockResult {
  const match = LOANS_PATH.exec(pathOf(request.url));
  if (!match) return fail(request, 404, 'Nie ma takiego zasobu API.');
  const id = match[1] ? decodeURIComponent(match[1]) : null;

  if (id === null) {
    if (request.method === 'GET') return ok(request, 200, sortForList(db.all()));
    if (request.method === 'POST') {
      const problem = validateNewLoan(request.body, today);
      if (problem) return fail(request, 400, problem);
      const body = request.body as NewLoan;
      const active = db.findActiveByBook(body.bookKey);
      if (active) {
        return fail(request, 409, `Ta książka jest już wypożyczona (${active.borrower}).`);
      }
      const loan: Loan = {
        id: db.nextId(),
        bookKey: body.bookKey,
        bookTitle: body.bookTitle.trim(),
        borrower: body.borrower.trim(),
        loanedAt: today,
        dueDate: body.dueDate,
        returnedAt: null,
      };
      db.insert(loan);
      return ok(request, 201, loan, new HttpHeaders({ Location: `/api/loans/${loan.id}` }));
    }
    return fail(request, 405, 'Metoda nieobsługiwana.', new HttpHeaders({ Allow: 'GET, POST' }));
  }

  const loan = db.find(id);
  const allowed = new HttpHeaders({ Allow: 'GET, PATCH, DELETE' });
  if (!['GET', 'PATCH', 'DELETE'].includes(request.method)) {
    return fail(request, 405, 'Metoda nieobsługiwana.', allowed);
  }
  if (!loan) return fail(request, 404, 'Nie znaleziono wypożyczenia.');

  if (request.method === 'GET') return ok(request, 200, loan);
  if (request.method === 'DELETE') {
    db.delete(id);
    return ok(request, 204, null);
  }

  const update = request.body as { returned?: unknown } | null;
  if (update?.returned !== true) return fail(request, 400, 'Oczekiwano pola "returned": true.');
  if (loan.returnedAt !== null) return fail(request, 409, 'To wypożyczenie jest już zakończone.');
  const returned: Loan = { ...loan, returnedAt: today };
  db.update(returned);
  return ok(request, 200, returned);
}

/**
 * Client-side mock of the `/api/loans` backend. Requests to other URLs go to the
 * network unchanged; matching ones are answered locally after a short delay.
 */
export const loansMockBackendInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isLoansApiUrl(request.url)) return next(request);

  const db = inject(LoansMockDatabase);
  const settings = inject(MockApiSettings);
  const latency = inject(MOCK_API_LATENCY_MS);

  return timer(latency).pipe(
    mergeMap(() => {
      const result = settings.outage()
        ? fail(request, 503, 'Symulowana awaria serwera wypożyczeń.')
        : handleLoansRequest(request, db, todayIso());
      return result instanceof HttpErrorResponse ? throwError(() => result) : of(result);
    }),
  );
};
