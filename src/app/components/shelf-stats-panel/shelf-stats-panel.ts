import { Component, input } from '@angular/core';
import { READING_STATUS_LABELS, READING_STATUSES, type ShelfStats } from '../../models/shelf';

@Component({
  selector: 'app-shelf-stats-panel',
  standalone: true,
  templateUrl: './shelf-stats-panel.html',
  styleUrl: './shelf-stats-panel.css',
})
export class ShelfStatsPanel {
  readonly stats = input.required<ShelfStats>();
  readonly statuses = READING_STATUSES;
  readonly labels = READING_STATUS_LABELS;
}
