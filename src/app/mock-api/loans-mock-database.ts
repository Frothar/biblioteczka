import { Injectable } from '@angular/core';
import type { Loan } from '../models/loan';
import { readJson, writeJson } from '../services/json-storage';

export const LOANS_DB_STORAGE_KEY = 'biblioteczka.mock-api.loans.v1';

function isLoan(value: unknown): value is Loan {
  if (!value || typeof value !== 'object') return false;
  const loan = value as Partial<Loan>;
  return (
    typeof loan.id === 'string' &&
    typeof loan.bookKey === 'string' &&
    typeof loan.borrower === 'string' &&
    typeof loan.dueDate === 'string' &&
    (loan.returnedAt === null || typeof loan.returnedAt === 'string')
  );
}

function isLoanList(value: unknown): value is Loan[] {
  return Array.isArray(value) && value.every(isLoan);
}

/**
 * "Server side" storage of the mocked loans API. It is kept apart from the
 * shelf data, the way a real backend database would be.
 */
@Injectable({ providedIn: 'root' })
export class LoansMockDatabase {
  private rows: Loan[] = readJson(LOANS_DB_STORAGE_KEY, isLoanList, []);

  all(): Loan[] {
    return this.rows.map((row) => ({ ...row }));
  }

  find(id: string): Loan | undefined {
    const row = this.rows.find((loan) => loan.id === id);
    return row ? { ...row } : undefined;
  }

  findActiveByBook(bookKey: string): Loan | undefined {
    return this.rows.find((loan) => loan.bookKey === bookKey && loan.returnedAt === null);
  }

  insert(loan: Loan): void {
    this.rows = [...this.rows, { ...loan }];
    this.persist();
  }

  update(loan: Loan): void {
    this.rows = this.rows.map((row) => (row.id === loan.id ? { ...loan } : row));
    this.persist();
  }

  delete(id: string): boolean {
    const before = this.rows.length;
    this.rows = this.rows.filter((row) => row.id !== id);
    this.persist();
    return this.rows.length < before;
  }

  nextId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private persist(): void {
    writeJson(LOANS_DB_STORAGE_KEY, this.rows);
  }
}
