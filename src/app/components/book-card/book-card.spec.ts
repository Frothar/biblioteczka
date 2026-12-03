import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookSummary } from '../../models/book';
import { BookCard } from './book-card';

const BOOK: BookSummary = {
  key: 'OL2577482W',
  title: 'Ostatnie życzenie',
  authors: ['Andrzej Sapkowski'],
  coverId: null,
  firstPublishYear: 1993,
  editionCount: 35,
};

describe('BookCard', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('renders the book and emits it when "add to shelf" is clicked', () => {
    const fixture = TestBed.createComponent(BookCard);
    fixture.componentRef.setInput('book', BOOK);
    fixture.detectChanges();
    const listener = vi.fn();
    fixture.componentInstance.addRequested.subscribe(listener);

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('h2')?.textContent).toContain('Ostatnie życzenie');
    expect(element.textContent).toContain('Andrzej Sapkowski');
    expect(element.querySelector('h2 a')?.getAttribute('href')).toBe('/katalog/OL2577482W');

    element.querySelector('button')?.click();
    expect(listener).toHaveBeenCalledWith(BOOK);
  });

  it('shows the shelf status instead of the button for saved books', () => {
    const fixture = TestBed.createComponent(BookCard);
    fixture.componentRef.setInput('book', BOOK);
    fixture.componentRef.setInput('shelfStatus', 'reading');
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('button')).toBeNull();
    expect(element.querySelector('.status-badge')?.textContent).toContain('Czytam');
  });
});
