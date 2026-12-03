import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import type { Loan, LoanUpdate, NewLoan } from '../models/loan';

/** Base URL of the loans REST API (served by the mock backend interceptor). */
export const LOANS_API_URL = '/api/loans';

@Injectable({ providedIn: 'root' })
export class LoansApi {
  private readonly http = inject(HttpClient);

  /** `GET /api/loans` -> 200 */
  getLoans(): Observable<Loan[]> {
    return this.http.get<Loan[]>(LOANS_API_URL);
  }

  /** `POST /api/loans` -> 201, or 400 (validation) / 409 (book already lent) */
  createLoan(loan: NewLoan): Observable<Loan> {
    return this.http.post<Loan>(LOANS_API_URL, loan);
  }

  /** `PATCH /api/loans/:id` -> 200, or 404 / 409 (already returned) */
  markReturned(id: string): Observable<Loan> {
    const body: LoanUpdate = { returned: true };
    return this.http.patch<Loan>(`${LOANS_API_URL}/${encodeURIComponent(id)}`, body);
  }

  /** `DELETE /api/loans/:id` -> 204, or 404 */
  deleteLoan(id: string): Observable<void> {
    return this.http.delete<void>(`${LOANS_API_URL}/${encodeURIComponent(id)}`);
  }
}
