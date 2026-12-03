import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatAuthors } from '../../logic/book-mappers';
import { describeDeadline, isOverdue } from '../../logic/dates';
import type { Loan } from '../../models/loan';
import {
  READING_STATUS_LABELS,
  READING_STATUSES,
  type ReadingStatus,
  type ShelfEntry,
} from '../../models/shelf';
import { BookCover } from '../book-cover/book-cover';
import { RatingStars } from '../rating-stars/rating-stars';

/** One book on the shelf with quick actions (status, rating, removal). */
@Component({
  selector: 'app-shelf-item',
  standalone: true,
  imports: [RouterLink, BookCover, RatingStars],
  templateUrl: './shelf-item.html',
  styleUrl: './shelf-item.css',
})
export class ShelfItem {
  readonly entry = input.required<ShelfEntry>();
  readonly loan = input<Loan | undefined>(undefined);
  readonly today = input.required<string>();
  readonly confirmingRemoval = input(false);

  readonly statusChange = output<ReadingStatus>();
  readonly ratingChange = output<number | null>();
  readonly removeRequested = output<void>();
  readonly removeConfirmed = output<void>();
  readonly removeCancelled = output<void>();

  readonly statuses = READING_STATUSES;
  readonly labels = READING_STATUS_LABELS;
  readonly authors = computed(() => formatAuthors(this.entry().authors));
  readonly loanText = computed(() => {
    const loan = this.loan();
    return loan ? `Pożyczona: ${loan.borrower}, ${describeDeadline(loan, this.today())}` : null;
  });
  readonly loanOverdue = computed(() => {
    const loan = this.loan();
    return !!loan && isOverdue(loan, this.today());
  });

  onStatusChange(event: Event): void {
    this.statusChange.emit((event.target as HTMLSelectElement).value as ReadingStatus);
  }
}
