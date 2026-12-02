import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { NestSesionService, describirError } from './nest-sesion.service';

// =============================================================================
//  S11 · Angular + NestJS · Interceptor funcional del backend Nest
// -----------------------------------------------------------------------------
//  Actúa SOLO sobre las peticiones cuya URL empieza por /nest. Las demás (dummyjson,
//  servidor propio de /api, Taller 10) pasan sin tocarse: así este interceptor
//  convive con tokenInterceptor y renovacionInterceptor sin pisarles el token.
//
//  Petición:   agrega Authorization: Bearer <access_token> si hay sesión.
//  Respuesta:  401 -> el token falta, está alterado o venció (JwtAuthGuard del backend):
//                     se cierra la sesión y se navega al login Nest con ?returnUrl=
//              403 -> el token es válido pero el rol no alcanza (RolesGuard del backend):
//                     la sesión sigue; el mensaje queda en NestSesionService.aviso()
//              En los dos casos el error sigue su camino: el componente también lo muestra.
//
//  Pareja en el backend:  nestInterceptor (pone el token)  <->  JwtAuthGuard (lo verifica)
// =============================================================================

export const nestInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/nest')) return next(req);

  const sesion = inject(NestSesionService);
  const router = inject(Router);
  const token = sesion.token();
  const salida = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(salida).pipe(
    catchError((err: HttpErrorResponse) => {
      // El 401 del propio login significa «credenciales incorrectas»: lo maneja el formulario.
      if (err.status === 401 && !req.url.startsWith('/nest/auth/login')) {
        sesion.cerrar();
        const actual = router.url.split('?')[0];
        router.navigate(['/s11/nest/login'], {
          queryParams: { returnUrl: actual.startsWith('/s11/nest/login') ? null : actual, motivo: describirError(err) },
        });
      }
      if (err.status === 403) sesion.aviso.set(describirError(err));
      return throwError(() => err);
    }),
  );
};
