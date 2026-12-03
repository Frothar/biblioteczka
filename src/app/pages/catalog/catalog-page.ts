import { Component, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  of,
  startWith,
  Subject,
  switchMap,
} from 'rxjs';
import { BookCard } from '../../components/book-card/book-card';
import { LoadError } from '../../components/load-error/load-error';
import { Pagination } from '../../components/pagination/pagination';
import { httpErrorMessage } from '../../errors/http-error-message';
import { toLoadState } from '../../logic/load-state';
import {
  MIN_QUERY_LENGTH,
  readSearchParams,
  sameSearch,
  toQueryParams,
  totalPages,
} from '../../logic/search-params';
import type { BookSummary, SearchResult } from '../../models/book';
import type { LoadState } from '../../models/load-state';
import type { ReadingStatus } from '../../models/shelf';
import { CatalogMemory } from '../../services/catalog-memory';
import { OpenLibraryApi, SEARCH_PAGE_SIZE } from '../../services/open-library-api';
import { ShelfStore } from '../../services/shelf-store';

const TYPING_DEBOUNCE_MS = 450;

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BookCard, LoadError, Pagination],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.css',
})
export class CatalogPage {
  private readonly api = inject(OpenLibraryApi);
  private readonly shelf = inject(ShelfStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly memory = inject(CatalogMemory);
  private readonly retry$ = new Subject<void>();

  readonly minQueryLength = MIN_QUERY_LENGTH;
  readonly skeletons = Array.from({ length: SEARCH_PAGE_SIZE }, (_, index) => index);
  readonly suggestions = [
    'Sapkowski',
    'Stanisław Lem',
    'Olga Tokarczuk',
    'Tolkien',
    'Harry Potter',
  ];
  readonly queryControl = new FormControl('', { nonNullable: true });

  /** URL query params are the single source of truth for what is searched. */
  private readonly params$ = this.route.queryParamMap.pipe(
    map(readSearchParams),
    distinctUntilChanged(sameSearch),
  );
  readonly params = toSignal(this.params$, { initialValue: { query: '', page: 1 } });

  readonly state = toSignal(
    combineLatest([this.params$, this.retry$.pipe(startWith(undefined))]).pipe(
      switchMap(([{ query, page }]) =>
        query.length < MIN_QUERY_LENGTH
          ? of<LoadState<SearchResult>>({ status: 'idle' })
          : this.api
              .searchBooks(query, page)
              .pipe(
                toLoadState<SearchResult>((error) =>
                  httpErrorMessage(error, 'Nie udało się przeszukać katalogu.'),
                ),
              ),
      ),
    ),
    { initialValue: { status: 'idle' } as LoadState<SearchResult> },
  );

  readonly pages = computed(() => {
    const state = this.state();
    return state.status === 'success' ? totalPages(state.data.total, state.data.pageSize) : 0;
  });

  constructor() {
    // Back/forward navigation changes the URL; keep the text field in sync with it.
    effect(() => {
      const { query } = this.params();
      if (this.queryControl.value.trim() !== query) {
        this.queryControl.setValue(query, { emitEvent: false });
      }
      this.memory.lastQueryParams.set(toQueryParams(this.params()));
    });

    // Search while typing, after a short pause (the request is cancelled by switchMap
    // when the user keeps typing).
    this.queryControl.valueChanges
      .pipe(
        debounceTime(TYPING_DEBOUNCE_MS),
        map((value) => value.trim()),
        distinctUntilChanged(),
        filter((query) => query !== this.params().query),
        filter((query) => query.length === 0 || query.length >= MIN_QUERY_LENGTH),
        takeUntilDestroyed(),
      )
      .subscribe((query) => this.navigate(query, 1, true));
  }

  submit(): void {
    this.navigate(this.queryControl.value.trim(), 1);
  }

  useSuggestion(query: string): void {
    this.queryControl.setValue(query, { emitEvent: false });
    this.navigate(query, 1);
  }

  changePage(page: number): void {
    this.navigate(this.params().query, page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  retry(): void {
    this.retry$.next();
  }

  statusOf(book: BookSummary): ReadingStatus | null {
    return this.shelf.find(book.key)?.status ?? null;
  }

  addToShelf(book: BookSummary): void {
    this.shelf.add(book, 'want-to-read');
  }

  private navigate(query: string, page: number, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toQueryParams({ query, page }),
      replaceUrl,
    });
  }
}
