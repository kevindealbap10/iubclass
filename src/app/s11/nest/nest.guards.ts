import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NestSesionService, RolNest } from './nest-sesion.service';

// =============================================================================
//  S11 · Angular + NestJS · Guards funcionales de sesión y de rol
// -----------------------------------------------------------------------------
//  sesionNestGuard      sin sesión -> UrlTree al login Nest con ?returnUrl=
//  rolGuard('docente')  FACTORY: una función que recibe el rol exigido y DEVUELVE
//                       el guard. Sin ese rol -> UrlTree a /s11/nest/no-autorizado.
//
//  En la ruta se encadenan: canActivate: [sesionNestGuard, rolGuard('docente')]
//  El router los evalúa en orden; el primero que no devuelve true decide.
//
//  Parejas en el backend:
//    sesionNestGuard      <->  JwtAuthGuard  (401 sin token válido)
//    rolGuard('docente')  <->  RolesGuard + @Roles('docente')  (403)
//
//  El guard del frontend decide qué VISTA se muestra; no protege los datos.
//  Quien envíe la petición con curl, o pulse un botón que la vista no oculta,
//  llega al backend, y es el backend el que responde 401 o 403.
// =============================================================================

export const sesionNestGuard: CanActivateFn = (_ruta, estado) => {
  return inject(NestSesionService).estaAutenticado()
    ? true
    : inject(Router).createUrlTree(['/s11/nest/login'], { queryParams: { returnUrl: estado.url } });
};

export function rolGuard(rol: RolNest): CanActivateFn {
  return (_ruta, estado) => {
    const sesion = inject(NestSesionService);
    const router = inject(Router);
    if (!sesion.estaAutenticado()) {
      return router.createUrlTree(['/s11/nest/login'], { queryParams: { returnUrl: estado.url } });
    }
    return sesion.rol() === rol
      ? true
      : router.createUrlTree(['/s11/nest/no-autorizado'], { queryParams: { requerido: rol, ruta: estado.url } });
  };
}
