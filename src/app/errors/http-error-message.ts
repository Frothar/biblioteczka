import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';
import type { ApiErrorBody } from '../models/loan';

const DEFAULT_MESSAGE = 'Nie udało się pobrać danych. Spróbuj ponownie.';

function serverMessage(body: unknown): string | null {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as ApiErrorBody;
    return typeof message === 'string' && message.trim() ? message : null;
  }
  return null;
}

/** Maps any error from an HTTP call to a short message for the user (in Polish). */
export function httpErrorMessage(error: unknown, fallback: string = DEFAULT_MESSAGE): string {
  if (error instanceof TimeoutError) {
    return 'Serwer odpowiada zbyt długo. Spróbuj ponownie za chwilę.';
  }
  if (!(error instanceof HttpErrorResponse)) {
    return 'Wystąpił nieoczekiwany problem z danymi.';
  }

  const fromServer = serverMessage(error.error);
  if (error.status === 0) return 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.';
  if (error.status === 400) return fromServer ?? 'Wysłane dane są niepoprawne.';
  if (error.status === 404) return fromServer ?? 'Nie znaleziono szukanego zasobu.';
  if (error.status === 409) return fromServer ?? 'Operacja koliduje z istniejącymi danymi.';
  if (error.status === 429) return 'Zbyt wiele zapytań. Odczekaj chwilę i spróbuj ponownie.';
  if (error.status >= 500) return 'Serwer jest chwilowo niedostępny. Spróbuj ponownie za chwilę.';
  return fallback;
}
