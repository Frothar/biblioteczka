import { computed, Injectable, signal } from '@angular/core';
import { computeShelfStats } from '../logic/shelf-query';
import {
  READING_STATUSES,
  type ReadingStatus,
  type ShelfBook,
  type ShelfEntry,
} from '../models/shelf';
import { readJson, writeJson } from './json-storage';

export const SHELF_STORAGE_KEY = 'biblioteczka.shelf.v1';

function isShelfEntry(value: unknown): value is ShelfEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<ShelfEntry>;
  return (
    typeof entry.key === 'string' &&
    typeof entry.title === 'string' &&
    Array.isArray(entry.authors) &&
    READING_STATUSES.includes(entry.status as ReadingStatus) &&
    typeof entry.addedAt === 'string'
  );
}

function isShelfEntryList(value: unknown): value is ShelfEntry[] {
  return Array.isArray(value) && value.every(isShelfEntry);
}

/**
 * The user's own shelf. State lives in a signal and every change is written to
 * localStorage, so the shelf survives page reloads and works offline.
 */
@Injectable({ providedIn: 'root' })
export class ShelfStore {
  private readonly entriesSignal = signal<ShelfEntry[]>(
    readJson(SHELF_STORAGE_KEY, isShelfEntryList, []),
  );
  private readonly saveFailedSignal = signal(false);

  readonly entries = this.entriesSignal.asReadonly();
  readonly saveFailed = this.saveFailedSignal.asReadonly();
  readonly count = computed(() => this.entriesSignal().length);
  readonly stats = computed(() => computeShelfStats(this.entriesSignal()));

  find(key: string): ShelfEntry | undefined {
    return this.entriesSignal().find((entry) => entry.key === key);
  }

  /** Adds a book; when it is already on the shelf only its status changes. */
  add(book: ShelfBook, status: ReadingStatus = 'want-to-read', now: Date = new Date()): void {
    if (this.find(book.key)) {
      this.setStatus(book.key, status, now);
      return;
    }
    const timestamp = now.toISOString();
    const entry: ShelfEntry = {
      key: book.key,
      title: book.title,
      authors: [...book.authors],
      coverId: book.coverId,
      firstPublishYear: book.firstPublishYear,
      status,
      rating: null,
      notes: '',
      addedAt: timestamp,
      updatedAt: timestamp,
    };
    this.commit([entry, ...this.entriesSignal()]);
  }

  /** Adds several books at once (used by the demo data button). */
  addMany(books: readonly (ShelfBook & { status: ReadingStatus })[], now: Date = new Date()): void {
    const existing = new Set(this.entriesSignal().map((entry) => entry.key));
    const added = books
      .filter((book) => !existing.has(book.key))
      .map((book, index): ShelfEntry => {
        const timestamp = new Date(now.getTime() - index * 1000).toISOString();
        return {
          ...book,
          authors: [...book.authors],
          rating: book.status === 'read' ? 5 : null,
          notes: '',
          addedAt: timestamp,
          updatedAt: timestamp,
        };
      });
    if (added.length) this.commit([...added, ...this.entriesSignal()]);
  }

  setStatus(key: string, status: ReadingStatus, now: Date = new Date()): void {
    this.patch(key, { status }, now);
  }

  setRating(key: string, rating: number | null, now: Date = new Date()): void {
    const value = rating === null ? null : Math.min(5, Math.max(1, Math.round(rating)));
    this.patch(key, { rating: value }, now);
  }

  setNotes(key: string, notes: string, now: Date = new Date()): void {
    this.patch(key, { notes: notes.trim() }, now);
  }

  remove(key: string): void {
    this.commit(this.entriesSignal().filter((entry) => entry.key !== key));
  }

  private patch(key: string, changes: Partial<ShelfEntry>, now: Date): void {
    const updatedAt = now.toISOString();
    this.commit(
      this.entriesSignal().map((entry) =>
        entry.key === key ? { ...entry, ...changes, updatedAt } : entry,
      ),
    );
  }

  private commit(entries: ShelfEntry[]): void {
    this.entriesSignal.set(entries);
    this.saveFailedSignal.set(!writeJson(SHELF_STORAGE_KEY, entries));
  }
}
