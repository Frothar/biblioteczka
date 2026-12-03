import { describe, expect, it } from 'vitest';
import type { Loan } from '../models/loan';
import {
  addDays,
  daysBetween,
  describeDeadline,
  formatDate,
  isOverdue,
  isValidIsoDate,
  todayIso,
} from './dates';

const LOAN: Loan = {
  id: '1',
  bookKey: 'OL1W',
  bookTitle: 'Solaris',
  borrower: 'Ola',
  loanedAt: '2026-12-01',
  dueDate: '2026-12-10',
  returnedAt: null,
};

describe('date helpers', () => {
  it('formats the local date and validates calendar dates', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('03.12.2026')).toBe(false);
    expect(formatDate('2026-12-03')).toBe('03.12.2026');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
    expect(daysBetween('2026-12-01', '2026-12-10')).toBe(9);
  });

  it('describes deadlines before, on and after the due date', () => {
    expect(describeDeadline(LOAN, '2026-12-07')).toBe('zwrot za 3 dni');
    expect(describeDeadline(LOAN, '2026-12-09')).toBe('zwrot za 1 dzień');
    expect(describeDeadline(LOAN, '2026-12-10')).toBe('zwrot dzisiaj');
    expect(describeDeadline(LOAN, '2026-12-12')).toBe('po terminie 2 dni');
    expect(isOverdue(LOAN, '2026-12-11')).toBe(true);
    expect(isOverdue({ ...LOAN, returnedAt: '2026-12-11' }, '2026-12-20')).toBe(false);
  });
});
