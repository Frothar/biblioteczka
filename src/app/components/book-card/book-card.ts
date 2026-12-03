import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatAuthors } from '../../logic/book-mappers';
import type { BookSummary } from '../../models/book';
import type { ReadingStatus } from '../../models/shelf';
import { BookCover } from '../book-cover/book-cover';
import { StatusBadge } from '../status-badge/status-badge';

/** Catalog search result. Presentational: data in through inputs, actions out through outputs. */
@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [RouterLink, BookCover, StatusBadge],
  templateUrl: './book-card.html',
  styleUrl: './book-card.css',
})
export class BookCard {
  readonly book = input.required<BookSummary>();
  /** Status on the user's shelf, `null` when the book is not saved. */
  readonly shelfStatus = input<ReadingStatus | null>(null);
  readonly addRequested = output<BookSummary>();

  readonly authors = computed(() => formatAuthors(this.book().authors));

  requestAdd(): void {
    this.addRequested.emit(this.book());
  }
}
