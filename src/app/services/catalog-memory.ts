import { Injectable, signal } from '@angular/core';
import type { Params } from '@angular/router';

/** Remembers the last catalog search, so "back to results" restores it. */
@Injectable({ providedIn: 'root' })
export class CatalogMemory {
  readonly lastQueryParams = signal<Params>({});
}
