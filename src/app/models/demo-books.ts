import type { ReadingStatus, ShelfBook } from './shelf';

/** Real Open Library works used by the "load sample data" button. */
export const DEMO_BOOKS: readonly (ShelfBook & { status: ReadingStatus })[] = [
  {
    key: 'OL2577482W',
    title: 'Ostatnie życzenie',
    authors: ['Andrzej Sapkowski'],
    coverId: 7360819,
    firstPublishYear: 1993,
    status: 'read',
  },
  {
    key: 'OL109524W',
    title: 'Solaris',
    authors: ['Stanisław Lem'],
    coverId: 12313764,
    firstPublishYear: 1961,
    status: 'reading',
  },
  {
    key: 'OL27482W',
    title: 'The Hobbit',
    authors: ['J.R.R. Tolkien'],
    coverId: 14627509,
    firstPublishYear: 1937,
    status: 'read',
  },
  {
    key: 'OL2852373W',
    title: 'Lalka',
    authors: ['Bolesław Prus'],
    coverId: 912117,
    firstPublishYear: 1890,
    status: 'want-to-read',
  },
  {
    key: 'OL1118880W',
    title: 'Pan Tadeusz',
    authors: ['Adam Mickiewicz'],
    coverId: 5985154,
    firstPublishYear: 1834,
    status: 'want-to-read',
  },
];
