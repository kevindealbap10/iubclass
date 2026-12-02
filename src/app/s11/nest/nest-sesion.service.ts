import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { vencimientoDe } from '../sesion.service';

// =============================================================================
//  S11 · Angular + NestJS · Sesión contra el backend api-nest (puerto 3001)
// -----------------------------------------------------------------------------
//  POST /nest/auth/login {correo, clave}  ->  {access_token, usuario:{correo, rol}}
//  El proxy de ng serve (proxy.conf.json) quita el prefijo /nest y reenvía a
//  http://localhost:3001/auth/login. Así el navegador habla con un solo origen
//  (localhost:4200) y no hace falta CORS.
//
//  Diferencias con SesionService (dummyjson):
//    - el backend Nest entrega UN token (access_token, 30 minutos), sin refresh;
//    - el usuario trae un ROL ('docente' | 'estudiante') que decide qué rutas ve;
//    - la copia va en sessionStorage: se borra al cerrar la pestaña.
//
//  Una signal privada guarda la respuesta; el resto son computed de solo lectura.
//    token()           -> lo lee nestInterceptor para el encabezado Authorization
//    estaAutenticado() -> lo consulta sesionNestGuard
//    esDocente()       -> lo consulta rolGuard('docente') y la vista
//
//  Usuarios de prueba (sql/03_usuarios.sql del backend):
//    docente@lab.local / Docente.2026        estudiante@lab.local / Estudiante.2026
// =============================================================================

export type RolNest = 'docente' | 'estudiante';
export interface UsuarioNest {
  correo: string;
  rol: RolNest;
}
export interface RespuestaLoginNest {
  access_token: string;
  usuario: UsuarioNest;
}

const CLAVE = 'iubclase-s11-nest';

function leer(): RespuestaLoginNest | null {
  try {
    const v = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(CLAVE) : null;
    return v ? (JSON.parse(v) as RespuestaLoginNest) : null;
  } catch {
    return null;
  }
}

/**
 * Convierte un error HTTP del backend en «código · mensaje».
 * El backend responde siempre {estado, mensaje, codigo?, detalle?}; en los 400 del
 * ValidationPipe, mensaje es una lista (una línea por regla del DTO que falló).
 */
export function describirError(e: HttpErrorResponse): string {
  if (e.status === 0) return 'Sin respuesta: el backend Nest no está en marcha (npm run api:nest).';
  const m = e.error?.mensaje ?? e.error?.message ?? e.statusText;
  const texto = Array.isArray(m) ? m.join(' · ') : String(m);
  const sql = e.error?.codigo ? ` (SQLSTATE ${e.error.codigo})` : '';
  return `${e.status} · ${texto}${sql}`;
}

@Injectable({ providedIn: 'root' })
export class NestSesionService {
  private readonly http = inject(HttpClient);
  private readonly datos = signal<RespuestaLoginNest | null>(leer());

  readonly token = computed(() => this.datos()?.access_token ?? null);
  readonly usuario = computed<UsuarioNest | null>(() => this.datos()?.usuario ?? null);
  readonly rol = computed<RolNest | null>(() => this.usuario()?.rol ?? null);
  readonly estaAutenticado = computed(() => this.token() !== null);
  readonly esDocente = computed(() => this.rol() === 'docente');
  readonly venceA = computed(() => vencimientoDe(this.token()));

  /** Último rechazo 403 del backend. Lo escribe nestInterceptor y lo muestra la vista padre. */
  readonly aviso = signal('');

  iniciar(correo: string, clave: string): Observable<RespuestaLoginNest> {
    return this.http
      .post<RespuestaLoginNest>('/nest/auth/login', { correo, clave })
      .pipe(tap((r) => this.guardar(r)));
  }

  cerrar(): void {
    this.guardar(null);
    this.aviso.set('');
  }

  private guardar(r: RespuestaLoginNest | null): void {
    this.datos.set(r);
    try {
      if (r) sessionStorage.setItem(CLAVE, JSON.stringify(r));
      else sessionStorage.removeItem(CLAVE);
    } catch { /* sin almacenamiento (render en el servidor): la sesión dura hasta recargar */ }
  }
}
