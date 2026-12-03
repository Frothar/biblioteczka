import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { isWorkId } from '../logic/book-mappers';

/**
 * Lets only well-formed Open Library work ids (e.g. `OL82563W`) reach the
 * details page; anything else is shown as "not found" without calling the API.
 */
export const workIdGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  return isWorkId(route.paramMap.get('workId')) ? true : router.parseUrl('/nie-znaleziono');
};
