import { catchError, map, of, startWith, type OperatorFunction } from 'rxjs';
import type { LoadState } from '../models/load-state';

/**
 * Turns a data stream into a view state: `loading` first, then `success` or `error`.
 * Errors are converted to a message, so the outer stream keeps living.
 */
export function toLoadState<T>(
  errorMessage: (error: unknown) => string,
): OperatorFunction<T, LoadState<T>> {
  return (source) =>
    source.pipe(
      map((data): LoadState<T> => ({ status: 'success', data })),
      catchError((error: unknown) =>
        of<LoadState<T>>({ status: 'error', message: errorMessage(error) }),
      ),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
}
