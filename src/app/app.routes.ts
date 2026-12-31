import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'scene',
    loadComponent: () =>
      import('./pages/scene/scene').then((m) => m.ScenePageComponent),
  },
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
