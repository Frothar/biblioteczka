import {
  READING_STATUSES,
  type ReadingStatus,
  type ShelfEntry,
  type ShelfFilter,
  type ShelfStats,
} from '../models/shelf';

const collator = new Intl.Collator('pl', { sensitivity: 'base' });

/** Lower-case and strip Polish diacritics so "Wiedźmin" matches "wiedzmin". */
export function normalizeForSearch(value: string): string {
  return value
    .toLocaleLowerCase('pl')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}

function matchesText(entry: ShelfEntry, text: string): boolean {
  if (!text) return true;
  const haystack = normalizeForSearch([entry.title, ...entry.authors, entry.notes].join(' '));
  return haystack.includes(text);
}

function compareEntries(sort: ShelfFilter['sort']): (a: ShelfEntry, b: ShelfEntry) => number {
  switch (sort) {
    case 'title':
      return (a, b) => collator.compare(a.title, b.title);
    case 'author':
      return (a, b) =>
        collator.compare(a.authors[0] ?? '￿', b.authors[0] ?? '￿') ||
        collator.compare(a.title, b.title);
    case 'rating':
      return (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || collator.compare(a.title, b.title);
    case 'recent':
    default:
      return (a, b) => b.addedAt.localeCompare(a.addedAt);
  }
}

/** Returns a new, filtered and sorted array; the input is never mutated. */
export function filterShelf(entries: readonly ShelfEntry[], filter: ShelfFilter): ShelfEntry[] {
  const text = normalizeForSearch(filter.text);
  return entries
    .filter((entry) => filter.status === 'all' || entry.status === filter.status)
    .filter((entry) => matchesText(entry, text))
    .sort(compareEntries(filter.sort));
}

export function computeShelfStats(entries: readonly ShelfEntry[]): ShelfStats {
  const byStatus = Object.fromEntries(READING_STATUSES.map((status) => [status, 0])) as Record<
    ReadingStatus,
    number
  >;
  for (const entry of entries) byStatus[entry.status]++;

  const ratings = entries.map((entry) => entry.rating).filter((r): r is number => r !== null);
  const averageRating = ratings.length
    ? Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10
    : null;

  return { total: entries.length, byStatus, averageRating };
}
