import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ShelfBook } from '../models/shelf';
import { SHELF_STORAGE_KEY, ShelfStore } from './shelf-store';

const BOOK: ShelfBook = {
  key: 'OL109524W',
  title: 'Solaris',
  authors: ['Stanisław Lem'],
  coverId: 12313764,
  firstPublishYear: 1961,
};
const NOW = new Date('2026-12-03T10:00:00.000Z');

describe('ShelfStore persistence', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('starts empty and tolerates corrupted storage', () => {
    expect(new ShelfStore().entries()).toEqual([]);
    localStorage.setItem(SHELF_STORAGE_KEY, '{not json');
    expect(new ShelfStore().entries()).toEqual([]);
    localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify([{ key: 1 }]));
    expect(new ShelfStore().entries()).toEqual([]);
  });

  it('saves added books and restores them in a fresh instance', () => {
    const store = new ShelfStore();
    store.add(BOOK, 'reading', NOW);

    const restored = new ShelfStore().entries();
    expect(restored).toHaveLength(1);
    expect(restored[0]).toMatchObject({
      key: 'OL109524W',
      status: 'reading',
      rating: null,
      addedAt: NOW.toISOString(),
    });
  });

  it('adding an existing book only changes its status', () => {
    const store = new ShelfStore();
    store.add(BOOK, 'want-to-read', NOW);
    store.add(BOOK, 'read', NOW);
    expect(store.count()).toBe(1);
    expect(store.find(BOOK.key)?.status).toBe('read');
  });

  it('updates rating (clamped to 1-5) and notes, then removes the book', () => {
    const store = new ShelfStore();
    store.add(BOOK, 'read', NOW);
    store.setRating(BOOK.key, 9, NOW);
    store.setNotes(BOOK.key, '  Ocean myśli  ', NOW);
    expect(new ShelfStore().find(BOOK.key)).toMatchObject({ rating: 5, notes: 'Ocean myśli' });
    expect(store.stats().byStatus.read).toBe(1);

    store.remove(BOOK.key);
    expect(new ShelfStore().entries()).toEqual([]);
  });
});
