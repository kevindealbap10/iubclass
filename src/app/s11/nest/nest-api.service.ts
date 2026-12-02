import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// =============================================================================
//  S11 · Angular + NestJS · Servicio de datos del backend Nest
// -----------------------------------------------------------------------------
//  Cada método es una ruta del backend (api-nest/README.md, tabla «Rutas»).
//  El servicio no agrega el token: lo hace nestInterceptor para todas las URL /nest.
//  La lista de estudiantes y la auditoría se leen con httpResource en los componentes;
//  aquí quedan las escrituras, que se disparan con un clic. observe: 'response' entrega
//  la respuesta completa (status incluido) para mostrar el código HTTP en la vista.
// =============================================================================

export const ESTADOS = ['ACTIVO', 'RETIRADO', 'APLAZADO'] as const;
export const PROGRAMAS = ['DSW', 'SOP', 'RDD'] as const;

export interface Estudiante {
  id_estudiante: number;
  nombre: string;
  cod_programa: string;
  semestre: number;
  estado: string;
}
export type CambiosEstudiante = Partial<Omit<Estudiante, 'id_estudiante'>>;

export interface FilaAuditoria {
  id_auditoria: number;
  tabla: string;
  operacion: 'INSERT' | 'UPDATE' | 'DELETE';
  clave: string;
  datos_antes: Record<string, unknown> | null;
  datos_despues: Record<string, unknown> | null;
  usuario: string;
  fecha: string;
}

export const URL_ESTUDIANTES = '/nest/estudiantes';
export const URL_AUDITORIA = '/nest/auditoria';

@Injectable({ providedIn: 'root' })
export class NestApi {
  private readonly http = inject(HttpClient);

  /** POST /estudiantes -> 201 · 400 DTO · 409 id repetido o programa inexistente · 422 disparador */
  crear(e: Estudiante) {
    return this.http.post<Estudiante>(URL_ESTUDIANTES, e, { observe: 'response' });
  }

  /** PATCH /estudiantes/:id -> 200 · 400 · 404 · 422 disparador */
  actualizar(id: number, cambios: CambiosEstudiante) {
    return this.http.patch<Estudiante>(`${URL_ESTUDIANTES}/${id}`, cambios, { observe: 'response' });
  }

  /** DELETE /estudiantes/:id -> 204 docente · 403 estudiante · 404 · 409 con matrículas */
  borrar(id: number) {
    return this.http.delete<void>(`${URL_ESTUDIANTES}/${id}`, { observe: 'response' });
  }
}
