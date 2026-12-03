import { describe, expect, it } from 'vitest';
import type { ShelfEntry } from '../models/shelf';
import { computeShelfStats, filterShelf, normalizeForSearch } from './shelf-query';

function entry(overrides: Partial<ShelfEntry>): ShelfEntry {
  return {
    key: 'OL1W',
    title: 'Tytuł',
    authors: [],
    coverId: null,
    firstPublishYear: null,
    status: 'want-to-read',
    rating: null,
    notes: '',
    addedAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

const ENTRIES: ShelfEntry[] = [
  entry({
    key: 'OL1W',
    title: 'Wiedźmin',
    authors: ['Andrzej Sapkowski'],
    status: 'read',
    rating: 4,
    addedAt: '2026-12-01T10:00:00.000Z',
  }),
  entry({
    key: 'OL2W',
    title: 'Solaris',
    authors: ['Stanisław Lem'],
    status: 'reading',
    rating: 5,
    addedAt: '2026-12-03T10:00:00.000Z',
  }),
  entry({
    key: 'OL3W',
    title: 'Lalka',
    authors: ['Bolesław Prus'],
    status: 'read',
    notes: 'Łódź i Warszawa',
    addedAt: '2026-12-02T10:00:00.000Z',
  }),
];

describe('shelf query', () => {
  it('ignores case and Polish diacritics when searching', () => {
    expect(normalizeForSearch('  Łódź ŻÓŁW ')).toBe('lodz zolw');
    const found = filterShelf(ENTRIES, { status: 'all', text: 'wiedzmin', sort: 'recent' });
    expect(found.map((e) => e.key)).toEqual(['OL1W']);
  });

  it('searches in authors and notes too', () => {
    expect(
      filterShelf(ENTRIES, { status: 'all', text: 'lem', sort: 'recent' }).map((e) => e.key),
    ).toEqual(['OL2W']);
    expect(
      filterShelf(ENTRIES, { status: 'all', text: 'lodz', sort: 'recent' }).map((e) => e.key),
    ).toEqual(['OL3W']);
  });

  it('filters by status and sorts by the chosen order', () => {
    const read = filterShelf(ENTRIES, { status: 'read', text: '', sort: 'title' });
    expect(read.map((e) => e.title)).toEqual(['Lalka', 'Wiedźmin']);

    const recent = filterShelf(ENTRIES, { status: 'all', text: '', sort: 'recent' });
    expect(recent.map((e) => e.key)).toEqual(['OL2W', 'OL3W', 'OL1W']);

    const rated = filterShelf(ENTRIES, { status: 'all', text: '', sort: 'rating' });
    expect(rated.map((e) => e.rating)).toEqual([5, 4, null]);
  });

  it('does not mutate the source array', () => {
    const copy = [...ENTRIES];
    filterShelf(ENTRIES, { status: 'all', text: '', sort: 'title' });
    expect(ENTRIES).toEqual(copy);
  });

  it('computes counts per status and the average rating', () => {
    expect(computeShelfStats(ENTRIES)).toEqual({
      total: 3,
      byStatus: { 'want-to-read': 0, reading: 1, read: 2 },
      averageRating: 4.5,
    });
    expect(computeShelfStats([]).averageRating).toBeNull();
  });
});
