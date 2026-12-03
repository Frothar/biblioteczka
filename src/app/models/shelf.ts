export type ReadingStatus = 'want-to-read' | 'reading' | 'read';

export const READING_STATUSES: readonly ReadingStatus[] = ['want-to-read', 'reading', 'read'];

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  'want-to-read': 'Chcę przeczytać',
  reading: 'Czytam',
  read: 'Przeczytane',
};

/** A book saved on the user's own shelf (persisted in localStorage). */
export interface ShelfEntry {
  key: string;
  title: string;
  authors: string[];
  coverId: number | null;
  firstPublishYear: number | null;
  status: ReadingStatus;
  /** 1-5 stars, `null` when not rated yet. */
  rating: number | null;
  notes: string;
  addedAt: string;
  updatedAt: string;
}

/** Book data needed to put a title on the shelf. */
export type ShelfBook = Pick<
  ShelfEntry,
  'key' | 'title' | 'authors' | 'coverId' | 'firstPublishYear'
>;

export type ShelfSort = 'recent' | 'title' | 'author' | 'rating';

export const SHELF_SORT_LABELS: Record<ShelfSort, string> = {
  recent: 'Ostatnio dodane',
  title: 'Tytuł A–Z',
  author: 'Autor A–Z',
  rating: 'Najwyżej ocenione',
};

export interface ShelfFilter {
  status: ReadingStatus | 'all';
  text: string;
  sort: ShelfSort;
}

export interface ShelfStats {
  total: number;
  byStatus: Record<ReadingStatus, number>;
  averageRating: number | null;
}
