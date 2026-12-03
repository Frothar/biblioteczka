import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { combineLatest, startWith, Subject, switchMap } from 'rxjs';
import { BookCover } from '../../components/book-cover/book-cover';
import { LoadError } from '../../components/load-error/load-error';
import { RatingStars } from '../../components/rating-stars/rating-stars';
import { httpErrorMessage } from '../../errors/http-error-message';
import { formatAuthors, toShelfBook } from '../../logic/book-mappers';
import { describeDeadline, formatDate } from '../../logic/dates';
import { toLoadState } from '../../logic/load-state';
import type { BookDetails } from '../../models/book';
import type { LoadState } from '../../models/load-state';
import { READING_STATUS_LABELS, READING_STATUSES, type ReadingStatus } from '../../models/shelf';
import { CatalogMemory } from '../../services/catalog-memory';
import { LoansStore } from '../../services/loans-store';
import { OpenLibraryApi } from '../../services/open-library-api';
import { ShelfStore } from '../../services/shelf-store';

@Component({
  selector: 'app-book-details-page',
  standalone: true,
  imports: [RouterLink, BookCover, LoadError, RatingStars],
  templateUrl: './book-details-page.html',
  styleUrl: './book-details-page.css',
})
export class BookDetailsPage {
  /** Route parameter `:workId`, bound by `withComponentInputBinding()`. */
  readonly workId = input.required<string>();

  private readonly api = inject(OpenLibraryApi);
  private readonly shelf = inject(ShelfStore);
  private readonly loans = inject(LoansStore);
  private readonly title = inject(Title);
  readonly memory = inject(CatalogMemory);
  private readonly retry$ = new Subject<void>();

  readonly statuses = READING_STATUSES;
  readonly labels = READING_STATUS_LABELS;
  readonly formatAuthors = formatAuthors;
  readonly formatDate = formatDate;

  readonly state = toSignal(
    combineLatest([toObservable(this.workId), this.retry$.pipe(startWith(undefined))]).pipe(
      switchMap(([workId]) =>
        this.api
          .getBookDetails(workId)
          .pipe(
            toLoadState<BookDetails>((error) =>
              httpErrorMessage(error, 'Nie udało się pobrać informacji o książce.'),
            ),
          ),
      ),
    ),
    { initialValue: { status: 'loading' } as LoadState<BookDetails> },
  );

  readonly entry = computed(() => this.shelf.find(this.workId()));
  readonly loan = computed(() => this.loans.activeLoanFor(this.workId()));
  readonly loanText = computed(() => {
    const loan = this.loan();
    return loan ? describeDeadline(loan, this.loans.today()) : null;
  });
  readonly openLibraryUrl = computed(() => `https://openlibrary.org/works/${this.workId()}`);

  readonly notesDraft = signal('');
  readonly notesSaved = signal(false);
  readonly confirmingRemoval = signal(false);

  constructor() {
    this.loans.ensureLoaded();

    effect(() => {
      const state = this.state();
      if (state.status === 'success') this.title.setTitle(`${state.data.title} | Biblioteczka`);
    });

    // Load stored notes into the editor whenever another book is opened.
    effect(() => {
      const workId = this.workId();
      untracked(() => {
        this.notesDraft.set(this.shelf.find(workId)?.notes ?? '');
        this.notesSaved.set(false);
        this.confirmingRemoval.set(false);
      });
    });
  }

  retry(): void {
    this.retry$.next();
  }

  add(details: BookDetails, status: ReadingStatus): void {
    this.shelf.add(toShelfBook(details), status);
  }

  setStatus(status: ReadingStatus): void {
    this.shelf.setStatus(this.workId(), status);
  }

  setRating(rating: number | null): void {
    this.shelf.setRating(this.workId(), rating);
  }

  onNotesInput(event: Event): void {
    this.notesDraft.set((event.target as HTMLTextAreaElement).value);
    this.notesSaved.set(false);
  }

  saveNotes(): void {
    this.shelf.setNotes(this.workId(), this.notesDraft());
    this.notesSaved.set(true);
  }

  remove(): void {
    this.shelf.remove(this.workId());
    this.confirmingRemoval.set(false);
  }
}
