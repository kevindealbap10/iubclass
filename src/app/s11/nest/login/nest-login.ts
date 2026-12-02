import { Component, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NestSesionService, describirError } from '../nest-sesion.service';

// =============================================================================
//  S11 · Angular + NestJS · Login · /s11/nest/login
// -----------------------------------------------------------------------------
//  Formulario reactivo con las mismas reglas que LoginDto del backend:
//    correo  -> Validators.required + Validators.email     <->  @IsEmail()
//    clave   -> Validators.required + minLength(8)         <->  @IsString() @MinLength(1)
//  (el DTO solo exige una clave no vacía; los 8 caracteres son una regla del cliente)
//  El formulario evita el viaje cuando el dato está mal; el DTO protege la API
//  cuando alguien la llama sin pasar por el formulario.
//
//  Respuestas: 200 -> sesión en la signal y navegación a ?returnUrl= (o a estudiantes)
//              401 -> «Credenciales inválidas» (el mensaje lo redacta el backend)
//  Los botones de acceso rápido llenan el formulario con los usuarios de prueba y lo envían.
// =============================================================================

@Component({
  selector: 'app-s11-nest-login',
  imports: [ReactiveFormsModule],
  template: `
    <h4 class="text-lg font-bold">Iniciar sesión en el backend Nest</h4>
    @if (motivo()) {
      <p class="estado aviso">La sesión se cerró: {{ motivo() }}</p>
    } @else if (returnUrl()) {
      <p class="estado aviso">La ruta {{ returnUrl() }} exige iniciar sesión.</p>
    }

    <div class="mt-3 flex flex-wrap gap-2">
      <button type="button" class="rapido" (click)="rapido('docente@lab.local', 'Docente.2026')">Entrar como docente</button>
      <button type="button" class="rapido" (click)="rapido('estudiante@lab.local', 'Estudiante.2026')">Entrar como estudiante</button>
    </div>

    <form [formGroup]="formulario" (ngSubmit)="enviar()" class="mt-3 grid max-w-sm gap-3">
      <label class="campo">Correo
        <input type="email" formControlName="correo" autocomplete="username" />
      </label>
      @if (formulario.controls.correo.touched && formulario.controls.correo.invalid) {
        <span class="falla">El correo es obligatorio y debe tener formato de correo.</span>
      }
      <label class="campo">Clave
        <input type="password" formControlName="clave" autocomplete="current-password" />
      </label>
      @if (formulario.controls.clave.touched && formulario.controls.clave.invalid) {
        <span class="falla">La clave es obligatoria y tiene al menos 8 caracteres.</span>
      }
      <button type="submit" class="boton" [disabled]="formulario.invalid || enviando()">
        {{ enviando() ? 'Validando…' : 'Entrar' }}
      </button>
      @if (error()) {
        <p class="estado error">{{ error() }}</p>
      }
    </form>
    <p class="mt-4 text-xs text-slate-500">
      Usuarios de prueba: docente&#64;lab.local / Docente.2026 · estudiante&#64;lab.local / Estudiante.2026
    </p>
  `,
  styles: `
    .campo { display: grid; gap: .25rem; font-size: .85rem; font-weight: 600; color: #334155; }
    .campo input { border: 1px solid #cbd5e1; border-radius: .5rem; padding: .4rem .6rem; font-weight: 400; }
    .falla { font-size: .8rem; color: #b91c1c; margin-top: -.5rem; }
    .boton { border-radius: .5rem; background: #1e3a8a; color: #fff; padding: .5rem; font-weight: 600; }
    .boton:disabled { opacity: .4; }
    .rapido { border-radius: .5rem; border: 1px solid #155e75; color: #155e75; padding: .35rem .8rem; font-size: .85rem; font-weight: 600; }
    .estado { margin-top: .75rem; border-radius: .5rem; padding: .6rem .8rem; font-size: .9rem; }
    .aviso { background: #fffbeb; color: #92400e; }
    .error { background: #fef2f2; color: #991b1b; }
  `,
})
export class NestLogin {
  private readonly sesion = inject(NestSesionService);
  private readonly router = inject(Router);

  /** ?returnUrl= lo pone sesionNestGuard; ?motivo= lo pone nestInterceptor ante un 401. */
  readonly returnUrl = input<string>();
  readonly motivo = input<string>();

  readonly enviando = signal(false);
  readonly error = signal('');

  readonly formulario = inject(FormBuilder).nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(8)]],
  });

  rapido(correo: string, clave: string): void {
    this.formulario.setValue({ correo, clave });
    this.enviar();
  }

  enviar(): void {
    const { correo, clave } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set('');
    this.sesion.iniciar(correo, clave).subscribe({
      next: () => this.router.navigateByUrl(this.returnUrl() || '/s11/nest/estudiantes'),
      error: (e: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(describirError(e));
      },
    });
  }
}
