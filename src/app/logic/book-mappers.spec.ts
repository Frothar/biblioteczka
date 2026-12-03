import { describe, expect, it } from 'vitest';
import {
  authorKeys,
  cleanDescription,
  coverUrl,
  isWorkId,
  mapSearchDoc,
  mapWork,
  readText,
  yearFrom,
} from './book-mappers';

describe('book mappers', () => {
  it('maps a search document and fills in missing fields', () => {
    expect(
      mapSearchDoc({
        key: '/works/OL2577482W',
        title: 'Ostatnie życzenie',
        author_name: ['Andrzej Sapkowski'],
        cover_i: 7360819,
        first_publish_year: 1993,
        edition_count: 35,
      }),
    ).toEqual({
      key: 'OL2577482W',
      title: 'Ostatnie życzenie',
      authors: ['Andrzej Sapkowski'],
      coverId: 7360819,
      firstPublishYear: 1993,
      editionCount: 35,
    });

    expect(mapSearchDoc({ key: '/works/OL1W' })).toEqual({
      key: 'OL1W',
      title: 'Bez tytułu',
      authors: [],
      coverId: null,
      firstPublishYear: null,
      editionCount: 0,
    });
  });

  it('accepts only well-formed work ids', () => {
    expect(isWorkId('OL82563W')).toBe(true);
    expect(isWorkId('OL82563M')).toBe(false);
    expect(isWorkId('../etc')).toBe(false);
    expect(isWorkId(null)).toBe(false);
  });

  it('builds cover URLs that return 404 instead of a blank image', () => {
    expect(coverUrl(123, 'M')).toBe('https://covers.openlibrary.org/b/id/123-M.jpg?default=false');
  });

  it('reads descriptions given as text or as a typed object', () => {
    expect(readText('plain')).toBe('plain');
    expect(readText({ type: '/type/text', value: 'typed' })).toBe('typed');
    expect(readText(undefined)).toBeNull();
  });

  it('removes Markdown references and source footnotes from descriptions', () => {
    const raw = [
      'A witcher hunts [monsters][1].',
      '',
      '----------',
      '([source][2])',
      '[1]: https://example.org/monsters',
      '[2]: https://example.org/source',
    ].join('\n');
    expect(cleanDescription(raw)).toBe('A witcher hunts monsters.');
    expect(cleanDescription('   ')).toBeNull();
  });

  it('maps a work with de-duplicated subjects and the first real cover', () => {
    const details = mapWork(
      {
        key: '/works/OL1W',
        title: 'Solaris',
        covers: [-1, 42],
        subjects: ['Science fiction', 'Science fiction', ' Planets ', 'nyt:list=2015-07-05'],
        first_publish_date: '1961',
        authors: [{ author: { key: '/authors/OL1A' } }],
      },
      ['Stanisław Lem'],
    );
    expect(details).toEqual({
      key: 'OL1W',
      title: 'Solaris',
      authors: ['Stanisław Lem'],
      description: null,
      subjects: ['Science fiction', 'Planets'],
      coverId: 42,
      firstPublishDate: '1961',
    });
  });

  it('extracts author ids and publication years', () => {
    expect(authorKeys({ key: 'x', authors: [{ author: { key: '/authors/OL1A' } }, {}] })).toEqual([
      'OL1A',
    ]);
    expect(yearFrom('June 1993')).toBe(1993);
    expect(yearFrom(null)).toBeNull();
  });
});
