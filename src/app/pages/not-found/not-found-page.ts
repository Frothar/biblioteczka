import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="container py-5 text-center" aria-labelledby="not-found-title">
      <p class="display-1 mb-0 text-secondary">404</p>
      <h1 id="not-found-title" class="h3">Nie znaleziono strony</h1>
      <p class="text-secondary">Ten adres nie prowadzi do żadnej części Biblioteczki.</p>
      <a class="btn btn-primary" routerLink="/katalog">Wróć do katalogu</a>
    </section>
  `,
})
export class NotFoundPage {}
