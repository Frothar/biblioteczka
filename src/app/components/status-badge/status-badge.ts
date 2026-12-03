import { Component, computed, input } from '@angular/core';
import { READING_STATUS_LABELS, type ReadingStatus } from '../../models/shelf';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge status-badge" [class]="'status-' + status()">{{ label() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<ReadingStatus>();
  readonly label = computed(() => READING_STATUS_LABELS[this.status()]);
}
