import type { Routes } from '@angular/router';
import { workIdGuard } from './guards/work-id.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'katalog' },
  {
    path: 'katalog',
    title: 'Katalog | Biblioteczka',
    loadComponent: () => import('./pages/catalog/catalog-page').then((m) => m.CatalogPage),
  },
  {
    path: 'katalog/:workId',
    title: 'Książka | Biblioteczka',
    canActivate: [workIdGuard],
    loadComponent: () =>
      import('./pages/book-details/book-details-page').then((m) => m.BookDetailsPage),
  },
  {
    path: 'polka',
    title: 'Moja półka | Biblioteczka',
    loadComponent: () => import('./pages/shelf/shelf-page').then((m) => m.ShelfPage),
  },
  {
    path: 'wypozyczenia',
    title: 'Wypożyczenia | Biblioteczka',
    loadComponent: () => import('./pages/loans/loans-page').then((m) => m.LoansPage),
  },
  {
    path: 'o-projekcie',
    title: 'O projekcie | Biblioteczka',
    loadComponent: () => import('./pages/about/about-page').then((m) => m.AboutPage),
  },
  {
    path: '**',
    title: 'Nie znaleziono | Biblioteczka',
    loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
