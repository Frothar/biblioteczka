import { Component, input, output } from '@angular/core';

/** 1-5 star rating. Clicking the current value again clears the rating. */
@Component({
  selector: 'app-rating-stars',
  standalone: true,
  templateUrl: './rating-stars.html',
  styleUrl: './rating-stars.css',
})
export class RatingStars {
  readonly rating = input<number | null>(null);
  readonly label = input('Ocena');
  readonly ratingChange = output<number | null>();

  readonly stars = [1, 2, 3, 4, 5] as const;

  choose(value: number): void {
    this.ratingChange.emit(value === this.rating() ? null : value);
  }
}
