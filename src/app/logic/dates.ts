import type { Loan } from '../models/loan';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar date as `YYYY-MM-DD`. */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function toUtcMs(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(toUtcMs(value));
  return date.toISOString().slice(0, 10) === value;
}

export function addDays(iso: string, days: number): string {
  return new Date(toUtcMs(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

export function isActiveLoan(loan: Loan): boolean {
  return loan.returnedAt === null;
}

export function isOverdue(loan: Loan, today: string): boolean {
  return isActiveLoan(loan) && loan.dueDate < today;
}

/** Human readable deadline, e.g. "zwrot za 3 dni" or "po terminie 2 dni". */
export function describeDeadline(loan: Loan, today: string): string {
  if (!isActiveLoan(loan)) return `zwrócona ${formatDate(loan.returnedAt ?? loan.dueDate)}`;
  const days = daysBetween(today, loan.dueDate);
  if (days === 0) return 'zwrot dzisiaj';
  if (days > 0) return `zwrot za ${days} ${pluralDays(days)}`;
  return `po terminie ${-days} ${pluralDays(-days)}`;
}

function pluralDays(count: number): string {
  return count === 1 ? 'dzień' : 'dni';
}

/** `2026-12-03` -> `03.12.2026` */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}
