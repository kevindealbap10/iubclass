import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NestSesionService } from './nest-sesion.service';

// =============================================================================
//  S11 · Angular + NestJS · Vista padre de /s11/nest
// -----------------------------------------------------------------------------
//  Muestra la sesión Nest (correo, rol, vencimiento del token), el último 403
//  que dejó nestInterceptor y la navegación de las tres vistas hijas.
//  El enlace de Auditoría se muestra a los dos roles a propósito: con rol
//  estudiante, rolGuard lleva a /s11/nest/no-autorizado.
//  Requiere el backend en marcha: npm run api:nest (puerto 3001).
// =============================================================================

@Component({
  selector: 'app-s11-nest',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, DatePipe],
  template: `
    <h3 class="text-xl font-bold text-slate-900">Angular + NestJS · CRUD con token y rol</h3>
    <p class="mt-1 text-xs text-slate-500">Backend: <code>/nest/…</code> → proxy de ng serve → <code>http://localhost:3001</code> (api-nest, base PGlite)</p>

    <div class="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-cyan-50 px-4 py-2 text-sm">
      @if (sesion.usuario(); as u) {
        <span>Sesión Nest de <strong>{{ u.correo }}</strong></span>
        <span class="rol" [class.docente]="sesion.esDocente()">rol {{ u.rol }}</span>
        @if (sesion.venceA(); as v) {
          <span class="text-xs text-slate-500">token vence a las {{ v | date: 'HH:mm:ss' }}</span>
        }
        <button type="button" class="opcion" (click)="salir()">Cerrar sesión Nest</button>
      } @else {
        <span class="text-slate-500">Sin sesión Nest</span>
      }
    </div>

    @if (sesion.aviso()) {
      <p class="mt-2 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900">
        Último rechazo del backend: <strong>{{ sesion.aviso() }}</strong>
        <button type="button" class="ml-2 text-xs underline" (click)="sesion.aviso.set('')">ocultar</button>
      </p>
    }

    <nav class="mt-3 flex flex-wrap gap-2">
      <a routerLink="login" routerLinkActive="activo" class="opcion">Login Nest</a>
      <a routerLink="estudiantes" routerLinkActive="activo" class="opcion">Estudiantes (sesión)</a>
      <a routerLink="auditoria" routerLinkActive="activo" class="opcion">Auditoría (docente)</a>
    </nav>
    <div class="mt-4">
      <router-outlet />
    </div>
  `,
  styles: `
    .opcion { border-radius: 9999px; border: 1px solid #cbd5e1; background: #fff; padding: 0.35rem 0.9rem;
      font-size: 0.85rem; font-weight: 600; color: #334155; }
    .activo { background: #155e75; border-color: #155e75; color: #fff; }
    .rol { border-radius: 9999px; background: #e2e8f0; padding: .1rem .6rem; font-size: .75rem; font-weight: 700; }
    .rol.docente { background: #1e3a8a; color: #fff; }
  `,
})
export class NestVista {
  protected readonly sesion = inject(NestSesionService);
  private readonly router = inject(Router);

  salir(): void {
    this.sesion.cerrar();
    this.router.navigate(['/s11/nest/login']);
  }
}
