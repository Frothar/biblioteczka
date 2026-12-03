import { InjectionToken, Injectable, signal } from '@angular/core';

/** Simulated network latency of the mock backend, in milliseconds. */
export const MOCK_API_LATENCY_MS = new InjectionToken<number>('MOCK_API_LATENCY_MS', {
  factory: () => 400,
});

/** Switches that let the presenter demonstrate error handling on demand. */
@Injectable({ providedIn: 'root' })
export class MockApiSettings {
  /** When enabled, every mock API call fails with HTTP 503. */
  readonly outage = signal(false);
}
