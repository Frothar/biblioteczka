/** A loan record returned by the (mocked) `/api/loans` REST API. */
export interface Loan {
  id: string;
  bookKey: string;
  bookTitle: string;
  borrower: string;
  /** Dates are ISO calendar dates: `YYYY-MM-DD`. */
  loanedAt: string;
  dueDate: string;
  returnedAt: string | null;
}

/** Body of `POST /api/loans`. */
export interface NewLoan {
  bookKey: string;
  bookTitle: string;
  borrower: string;
  dueDate: string;
}

/** Body of `PATCH /api/loans/:id`. */
export interface LoanUpdate {
  returned: boolean;
}

/** Error body sent by the API for 4xx/5xx responses. */
export interface ApiErrorBody {
  message: string;
}
