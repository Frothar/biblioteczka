import { Component, input, output } from '@angular/core';

/** Error message with a "try again" action, shared by views that call an API. */
@Component({
  selector: 'app-load-error',
  standalone: true,
  template: `
    <div class="alert alert-danger d-flex flex-wrap align-items-center gap-3" role="alert">
      <span class="flex-grow-1">{{ message() }}</span>
      <button type="button" class="btn btn-outline-danger btn-sm" (click)="retry.emit()">
        Spróbuj ponownie
      </button>
    </div>
  `,
})
export class LoadError {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
