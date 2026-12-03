import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShelfItem } from '../../components/shelf-item/shelf-item';
import { ShelfStatsPanel } from '../../components/shelf-stats-panel/shelf-stats-panel';
import { filterShelf } from '../../logic/shelf-query';
import { DEMO_BOOKS } from '../../models/demo-books';
import {
  READING_STATUS_LABELS,
  READING_STATUSES,
  type ReadingStatus,
  SHELF_SORT_LABELS,
  type ShelfFilter,
  type ShelfSort,
} from '../../models/shelf';
import { LoansStore } from '../../services/loans-store';
import { ShelfStore } from '../../services/shelf-store';

@Component({
  selector: 'app-shelf-page',
  standalone: true,
  imports: [RouterLink, ShelfItem, ShelfStatsPanel],
  templateUrl: './shelf-page.html',
  styleUrl: './shelf-page.css',
})
export class ShelfPage {
  readonly shelf = inject(ShelfStore);
  readonly loans = inject(LoansStore);

  readonly statusOptions: readonly (ReadingStatus | 'all')[] = ['all', ...READING_STATUSES];
  readonly statusLabels: Record<ReadingStatus | 'all', string> = {
    all: 'Wszystkie',
    ...READING_STATUS_LABELS,
  };
  readonly sortOptions = Object.keys(SHELF_SORT_LABELS) as ShelfSort[];
  readonly sortLabels = SHELF_SORT_LABELS;

  readonly status = signal<ShelfFilter['status']>('all');
  readonly text = signal('');
  readonly sort = signal<ShelfSort>('recent');
  readonly pendingRemoval = signal<string | null>(null);

  readonly visibleEntries = computed(() =>
    filterShelf(this.shelf.entries(), {
      status: this.status(),
      text: this.text(),
      sort: this.sort(),
    }),
  );

  constructor() {
    this.loans.ensureLoaded();
  }

  countFor(status: ReadingStatus | 'all'): number {
    const stats = this.shelf.stats();
    return status === 'all' ? stats.total : stats.byStatus[status];
  }

  onTextInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  onSortChange(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as ShelfSort);
  }

  clearFilters(): void {
    this.status.set('all');
    this.text.set('');
  }

  setStatus(key: string, status: ReadingStatus): void {
    this.shelf.setStatus(key, status);
  }

  setRating(key: string, rating: number | null): void {
    this.shelf.setRating(key, rating);
  }

  confirmRemoval(key: string): void {
    this.shelf.remove(key);
    this.pendingRemoval.set(null);
  }

  loadDemoBooks(): void {
    this.shelf.addMany(DEMO_BOOKS);
  }
}
