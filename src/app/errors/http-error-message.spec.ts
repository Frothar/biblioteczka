import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, NEVER, timeout } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { httpErrorMessage } from './http-error-message';

function httpError(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('httpErrorMessage', () => {
  it('explains network, rate-limit and server errors', () => {
    expect(httpErrorMessage(httpError(0))).toContain('Brak połączenia');
    expect(httpErrorMessage(httpError(429))).toContain('Zbyt wiele zapytań');
    expect(httpErrorMessage(httpError(503))).toContain('chwilowo niedostępny');
  });

  it('prefers the message sent by the API for client errors', () => {
    expect(httpErrorMessage(httpError(409, { message: 'Książka jest już wypożyczona.' }))).toBe(
      'Książka jest już wypożyczona.',
    );
    expect(httpErrorMessage(httpError(400))).toBe('Wysłane dane są niepoprawne.');
  });

  it('handles timeouts, unexpected errors and the fallback', async () => {
    const timeoutError = await firstValueFrom(NEVER.pipe(timeout(1))).catch((error) => error);
    expect(httpErrorMessage(timeoutError)).toContain('zbyt długo');
    expect(httpErrorMessage(new Error('boom'))).toContain('nieoczekiwany');
    expect(httpErrorMessage(httpError(418), 'Własny komunikat')).toBe('Własny komunikat');
  });
});
