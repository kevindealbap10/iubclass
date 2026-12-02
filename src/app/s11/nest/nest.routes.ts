import { Routes } from '@angular/router';
import { NestVista } from './nest';
import { rolGuard, sesionNestGuard } from './nest.guards';

// =============================================================================
//  S11 · Angular + NestJS · Rutas hijas de /s11/nest (loadChildren desde s11.routes.ts)
//    /s11/nest/login          -> NestLogin          pública
//    /s11/nest/estudiantes    -> NestEstudiantes    sesionNestGuard
//    /s11/nest/auditoria      -> NestAuditoria      sesionNestGuard + rolGuard('docente')
//    /s11/nest/no-autorizado  -> NoAutorizado       destino de rolGuard
// =============================================================================

export const NEST_ROUTES: Routes = [
  {
    path: '',
    component: NestVista,
    children: [
      { path: '', redirectTo: 'estudiantes', pathMatch: 'full' },
      { path: 'login', title: 'S11 · Nest · Login', loadComponent: () => import('./login/nest-login').then((m) => m.NestLogin) },
      {
        path: 'estudiantes', title: 'S11 · Nest · Estudiantes', canActivate: [sesionNestGuard],
        loadComponent: () => import('./estudiantes/nest-estudiantes').then((m) => m.NestEstudiantes),
      },
      {
        path: 'auditoria', title: 'S11 · Nest · Auditoría', canActivate: [sesionNestGuard, rolGuard('docente')],
        loadComponent: () => import('./auditoria/nest-auditoria').then((m) => m.NestAuditoria),
      },
      { path: 'no-autorizado', title: 'S11 · Nest · No autorizado', loadComponent: () => import('./no-autorizado').then((m) => m.NoAutorizado) },
    ],
  },
];
