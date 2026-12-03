import { Component, computed, inject, type OnInit, signal } from '@angular/core';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, type Observable } from 'rxjs';
import { httpErrorMessage } from '../../errors/http-error-message';
import { addDays, describeDeadline, formatDate, isOverdue, todayIso } from '../../logic/dates';
import type { Loan } from '../../models/loan';
import { MockApiSettings } from '../../mock-api/mock-api-settings';
import { LoansStore } from '../../services/loans-store';
import { ShelfStore } from '../../services/shelf-store';

const DEFAULT_LOAN_DAYS = 14;

/** Validator: the date must not be earlier than today. */
export function notInPast(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value < todayIso() ? { pastDate: true } : null;
}

@Component({
  selector: 'app-loans-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './loans-page.html',
  styleUrl: './loans-page.css',
})
export class LoansPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(LoansStore);
  readonly shelf = inject(ShelfStore);
  readonly mockApi = inject(MockApiSettings);

  readonly formatDate = formatDate;
  readonly minDate = todayIso();

  readonly form = new FormGroup({
    bookKey: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    borrower: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    }),
    dueDate: new FormControl(addDays(todayIso(), DEFAULT_LOAN_DAYS), {
      nonNullable: true,
      validators: [Validators.required, notInPast],
    }),
  });

  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly formSuccess = signal<string | null>(null);
  readonly busyLoanId = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  /** Only books that are on the shelf and not lent at the moment can be lent. */
  readonly availableBooks = computed(() => {
    const lent = new Set(this.store.active().map((loan) => loan.bookKey));
    return this.shelf.entries().filter((entry) => !lent.has(entry.key));
  });

  constructor() {
    this.store.ensureLoaded();
  }

  /** `?ksiazka=OL...W` (link from the details page) preselects the book in the form. */
  ngOnInit(): void {
    const preselected = this.route.snapshot.queryParamMap.get('ksiazka');
    if (preselected && this.shelf.find(preselected)) {
      this.form.controls.bookKey.setValue(preselected);
    }
  }

  isOverdue(loan: Loan): boolean {
    return isOverdue(loan, this.store.today());
  }

  deadline(loan: Loan): string {
    return describeDeadline(loan, this.store.today());
  }

  showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  submit(): void {
    this.formSuccess.set(null);
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { bookKey, borrower, dueDate } = this.form.getRawValue();
    const book = this.shelf.find(bookKey);
    this.submitting.set(true);
    this.store
      .create({ bookKey, bookTitle: book?.title ?? bookKey, borrower, dueDate })
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (loan) => {
          this.formSuccess.set(
            `Zapisano: „${loan.bookTitle}” dla ${loan.borrower} do ${formatDate(loan.dueDate)}.`,
          );
          this.form.reset();
        },
        error: (error: unknown) =>
          this.formError.set(httpErrorMessage(error, 'Nie udało się zapisać wypożyczenia.')),
      });
  }

  markReturned(loan: Loan): void {
    this.runAction(loan.id, this.store.markReturned(loan.id));
  }

  deleteLoan(loan: Loan): void {
    this.runAction(loan.id, this.store.delete(loan.id));
  }

  toggleOutage(event: Event): void {
    this.mockApi.outage.set((event.target as HTMLInputElement).checked);
  }

  private runAction(loanId: string, action: Observable<unknown>): void {
    this.actionError.set(null);
    this.busyLoanId.set(loanId);
    action.pipe(finalize(() => this.busyLoanId.set(null))).subscribe({
      error: (error: unknown) =>
        this.actionError.set(httpErrorMessage(error, 'Operacja się nie powiodła.')),
    });
  }
}
