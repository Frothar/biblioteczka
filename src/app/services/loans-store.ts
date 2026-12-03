import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, type Observable, tap } from 'rxjs';
import { httpErrorMessage } from '../errors/http-error-message';
import { isActiveLoan, isOverdue, todayIso } from '../logic/dates';
import type { Loan, NewLoan } from '../models/loan';
import { LoansApi } from './loans-api';

/** Shared state of loans fetched from the loans REST API. */
@Injectable({ providedIn: 'root' })
export class LoansStore {
  private readonly api = inject(LoansApi);

  private readonly loansSignal = signal<Loan[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly loadedSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly today = signal(todayIso());
  readonly loans = this.loansSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly active = computed(() =>
    this.loansSignal()
      .filter(isActiveLoan)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  );
  readonly returned = computed(() =>
    this.loansSignal()
      .filter((loan) => !isActiveLoan(loan))
      .sort((a, b) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? '')),
  );
  readonly overdueCount = computed(
    () => this.active().filter((loan) => isOverdue(loan, this.today())).length,
  );

  activeLoanFor(bookKey: string): Loan | undefined {
    return this.active().find((loan) => loan.bookKey === bookKey);
  }

  load(): void {
    if (this.loadingSignal()) return;
    this.today.set(todayIso());
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api
      .getLoans()
      .pipe(finalize(() => this.loadingSignal.set(false)))
      .subscribe({
        next: (loans) => {
          this.loansSignal.set(loans);
          this.loadedSignal.set(true);
        },
        error: (error: unknown) =>
          this.errorSignal.set(httpErrorMessage(error, 'Nie udało się pobrać wypożyczeń.')),
      });
  }

  ensureLoaded(): void {
    if (!this.loadedSignal()) this.load();
  }

  create(loan: NewLoan): Observable<Loan> {
    return this.api
      .createLoan(loan)
      .pipe(tap((created) => this.loansSignal.update((loans) => [...loans, created])));
  }

  markReturned(id: string): Observable<Loan> {
    return this.api.markReturned(id).pipe(tap((updated) => this.replace(updated)));
  }

  delete(id: string): Observable<void> {
    return this.api
      .deleteLoan(id)
      .pipe(tap(() => this.loansSignal.update((loans) => loans.filter((loan) => loan.id !== id))));
  }

  private replace(updated: Loan): void {
    this.loansSignal.update((loans) =>
      loans.map((loan) => (loan.id === updated.id ? updated : loan)),
    );
  }
}
