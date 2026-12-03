import { Component, computed, input, signal } from '@angular/core';
import { type CoverSize, coverUrl } from '../../logic/book-mappers';
import { hueOf, initialsOf } from '../../logic/cover-placeholder';

/** Book cover from Open Library with a generated placeholder when it is missing. */
@Component({
  selector: 'app-book-cover',
  standalone: true,
  templateUrl: './book-cover.html',
  styleUrl: './book-cover.css',
  host: { '[class.skeleton]': 'isLoading()' },
})
export class BookCover {
  readonly coverId = input<number | null>(null);
  readonly title = input.required<string>();
  readonly size = input<CoverSize>('M');

  private readonly failedCoverId = signal<number | null>(null);
  private readonly loadedSrc = signal<string | null>(null);

  readonly src = computed(() => {
    const id = this.coverId();
    return id && id !== this.failedCoverId() ? coverUrl(id, this.size()) : null;
  });
  readonly isLoading = computed(() => this.src() !== null && this.src() !== this.loadedSrc());
  readonly initials = computed(() => initialsOf(this.title()));
  readonly hue = computed(() => hueOf(this.title()));

  onImageLoad(): void {
    this.loadedSrc.set(this.src());
  }

  onImageError(): void {
    this.failedCoverId.set(this.coverId());
  }
}
