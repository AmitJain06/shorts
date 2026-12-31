import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'yt-short',
    loadComponent: () =>
      import('./pages/yt-short/yt-short').then((m) => m.YtShort),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'yt-short',
  },
];
