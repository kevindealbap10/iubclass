import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NestSesionService } from './nest-sesion.service';

// S11 · Angular + NestJS · Destino de rolGuard: la sesión existe pero el rol no alcanza.
// ?requerido= y ?ruta= llegan como input() gracias a withComponentInputBinding.
@Component({
  selector: 'app-s11-nest-no-autorizado',
  imports: [RouterLink],
  template: `
    <h3 class="text-lg font-bold text-red-800">Acceso no autorizado</h3>
    <p class="mt-2 text-sm text-slate-700">
      La ruta <code>{{ ruta() || '(sin ruta)' }}</code> exige el rol <strong>{{ requerido() }}</strong>.
      La sesión actual tiene el rol <strong>{{ sesion.rol() ?? 'ninguno' }}</strong>.
    </p>
    <p class="mt-2 text-sm text-slate-600">
      Esta página la decide <code>rolGuard('{{ requerido() }}')</code> en el navegador. Si la misma petición
      se envía directamente a <code>GET /nest/auditoria</code>, el backend responde 403 con RolesGuard.
    </p>
    <a routerLink="/s11/nest/estudiantes" class="mt-4 inline-block text-sm font-semibold text-cyan-800 underline">Volver a estudiantes</a>
  `,
})
export class NoAutorizado {
  protected readonly sesion = inject(NestSesionService);
  readonly requerido = input<string>();
  readonly ruta = input<string>();
}
