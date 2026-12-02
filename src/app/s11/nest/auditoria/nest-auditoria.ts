import { Component } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { describirError } from '../nest-sesion.service';
import { FilaAuditoria, URL_AUDITORIA } from '../nest-api.service';

// =============================================================================
//  S11 · Angular + NestJS · Auditoría · /s11/nest/auditoria (solo docente)
// -----------------------------------------------------------------------------
//  GET /nest/auditoria?limite=50 -> filas que escribe el disparador AFTER
//  trg_estudiantes_auditar dentro de PostgreSQL, nunca el código de la API.
//  Cada INSERT, UPDATE y DELETE de la vista Estudiantes deja aquí una fila con
//  el correo del usuario del token, la operación y la fila antes y después.
//
//  Dos controles para la misma regla:
//    rolGuard('docente')         -> el estudiante no llega a esta vista
//    RolesGuard + @Roles(...)    -> si llega la petición, el backend responde 403
// =============================================================================

@Component({
  selector: 'app-s11-nest-auditoria',
  imports: [DatePipe, JsonPipe],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-lg font-bold">Auditoría · GET /nest/auditoria?limite=50</h4>
      <button type="button" class="opcion" (click)="filas.reload()">Recargar</button>
    </div>

    @if (filas.isLoading()) {
      <p class="mt-2 text-sm text-slate-500">Cargando…</p>
    } @else if (filas.error()) {
      <p class="mt-2 rounded-lg bg-red-50 px-3 py-2 font-mono text-sm text-red-800">{{ error() }}</p>
    }

    <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200">
      <table class="w-full text-left text-xs">
        <thead class="bg-slate-900 uppercase tracking-wider text-white">
          <tr><th class="px-2 py-2">#</th><th class="px-2 py-2">Fecha</th><th class="px-2 py-2">Usuario</th>
            <th class="px-2 py-2">Operación</th><th class="px-2 py-2">Clave</th>
            <th class="px-2 py-2">Datos antes</th><th class="px-2 py-2">Datos después</th></tr>
        </thead>
        <tbody>
          @for (f of filas.value() ?? []; track f.id_auditoria) {
            <tr class="border-t border-slate-100 align-top">
              <td class="px-2 py-2 font-mono">{{ f.id_auditoria }}</td>
              <td class="px-2 py-2 whitespace-nowrap">{{ f.fecha | date: 'dd/MM/yyyy HH:mm:ss' }}</td>
              <td class="px-2 py-2">{{ f.usuario }}</td>
              <td class="px-2 py-2"><span class="op" [attr.data-op]="f.operacion">{{ f.operacion }}</span></td>
              <td class="px-2 py-2 font-mono">{{ f.tabla }}/{{ f.clave }}</td>
              <td class="px-2 py-2"><pre>{{ f.datos_antes | json }}</pre></td>
              <td class="px-2 py-2"><pre>{{ f.datos_despues | json }}</pre></td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="px-2 py-3 text-slate-500">{{ filas.isLoading() ? 'Cargando…' : 'Sin filas de auditoría.' }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .opcion { border-radius: 9999px; border: 1px solid #cbd5e1; background: #fff; padding: .35rem .9rem; font-size: .85rem; font-weight: 600; color: #334155; }
    pre { margin: 0; font-size: .7rem; white-space: pre-wrap; max-width: 16rem; }
    .op { border-radius: .3rem; padding: .05rem .4rem; font-weight: 700; background: #e2e8f0; }
    .op[data-op='INSERT'] { background: #dcfce7; color: #166534; }
    .op[data-op='UPDATE'] { background: #fef9c3; color: #854d0e; }
    .op[data-op='DELETE'] { background: #fee2e2; color: #991b1b; }
  `,
})
export class NestAuditoria {
  readonly filas = httpResource<FilaAuditoria[]>(() => `${URL_AUDITORIA}?limite=50`);

  error(): string {
    const e = this.filas.error();
    return e instanceof HttpErrorResponse ? describirError(e) : String(e);
  }
}
