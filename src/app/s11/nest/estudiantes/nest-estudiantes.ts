import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NestSesionService, describirError } from '../nest-sesion.service';
import { ESTADOS, Estudiante, NestApi, PROGRAMAS, URL_ESTUDIANTES } from '../nest-api.service';

// =============================================================================
//  S11 · Angular + NestJS · CRUD de estudiantes · /s11/nest/estudiantes
// -----------------------------------------------------------------------------
//  Lectura:   httpResource(() => '/nest/estudiantes') -> value(), isLoading(), error()
//             Después de cada escritura, lista.reload() vuelve a pedir la lista.
//  Escritura: NestApi.crear / actualizar / borrar  ->  POST · PATCH · DELETE
//
//  Validadores del formulario  <->  DTO del backend (ValidationPipe)
//    id_estudiante  required, min(1)              <->  @IsInt() @Min(1)
//    nombre         required, maxLength(60)       <->  @IsString() @Length(1, 60)
//    cod_programa   required, pattern 3 letras    <->  @Length(3, 3)
//    semestre       required, min(1), max(10)     <->  @IsInt() @Min(1) @Max(10)
//    estado         lista cerrada                 <->  @IsIn(ESTADOS)
//  La regla «nombre y apellido» NO está en el formulario: la aplica el disparador
//  BEFORE de la base y llega como 422. Así el grupo ve las tres capas responder.
//
//  Cada respuesta se muestra con su código HTTP y el mensaje del backend:
//    201 creado · 200 actualizado · 204 borrado
//    400 DTO · 403 rol · 404 no existe · 409 id repetido o programa inexistente · 422 disparador
//
//  El botón Borrar se muestra también con rol estudiante, a propósito. Ocultarlo
//  sería solo comodidad visual: el control real es RolesGuard en el backend, que
//  responde 403 aunque la petición llegue desde el navegador, curl o Postman.
// =============================================================================

interface Resultado {
  ok: boolean;
  texto: string;
}

@Component({
  selector: 'app-s11-nest-estudiantes',
  imports: [ReactiveFormsModule],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-lg font-bold">Estudiantes · GET /nest/estudiantes</h4>
      <button type="button" class="opcion" (click)="lista.reload()">Recargar</button>
    </div>

    @if (resultado(); as r) {
      <p class="estado" [class.ok]="r.ok" [class.error]="!r.ok">{{ r.texto }}</p>
    }

    @if (lista.isLoading()) {
      <p class="mt-2 text-sm text-slate-500">Cargando…</p>
    } @else if (lista.error()) {
      <p class="estado error">{{ errorLista() }}</p>
    }

    <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-900 text-xs uppercase tracking-wider text-white">
          <tr><th class="px-3 py-2">Id</th><th class="px-3 py-2">Nombre</th><th class="px-3 py-2">Programa</th>
            <th class="px-3 py-2">Semestre</th><th class="px-3 py-2">Estado</th><th class="px-3 py-2">Acciones</th></tr>
        </thead>
        <tbody>
          @for (e of lista.value() ?? []; track e.id_estudiante) {
            <tr class="border-t border-slate-100" [class.bg-cyan-50]="editando() === e.id_estudiante">
              <td class="px-3 py-2 font-mono">{{ e.id_estudiante }}</td>
              <td class="px-3 py-2 font-semibold">{{ e.nombre }}</td>
              <td class="px-3 py-2">{{ e.cod_programa }}</td>
              <td class="px-3 py-2">{{ e.semestre }}</td>
              <td class="px-3 py-2">{{ e.estado }}</td>
              <td class="px-3 py-2 whitespace-nowrap">
                <button type="button" class="accion" (click)="editar(e)">Editar</button>
                <button type="button" class="accion peligro" (click)="borrar(e)">Borrar</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="px-3 py-3 text-slate-500">{{ lista.isLoading() ? 'Cargando…' : 'Sin estudiantes.' }}</td></tr>
          }
        </tbody>
      </table>
    </div>
    @if (!sesion.esDocente()) {
      <p class="mt-2 text-xs text-slate-500">
        Con rol estudiante el botón Borrar sigue visible: al pulsarlo, el backend responde 403 (RolesGuard).
      </p>
    }

    <h4 class="mt-6 text-lg font-bold">
      {{ editando() === null ? 'Nuevo estudiante · POST /nest/estudiantes' : 'Editar estudiante ' + editando() + ' · PATCH /nest/estudiantes/' + editando() }}
    </h4>
    <form [formGroup]="formulario" (ngSubmit)="guardar()" class="mt-3 grid max-w-xl grid-cols-2 gap-3">
      <label class="campo">Id
        <input type="number" formControlName="id_estudiante" />
        @if (c.id_estudiante.touched && c.id_estudiante.invalid) { <span class="falla">Entero mayor que 0.</span> }
      </label>
      <label class="campo">Programa
        <input formControlName="cod_programa" list="programas-nest" maxlength="5" />
        <datalist id="programas-nest">
          @for (p of programas; track p) { <option [value]="p"></option> }
        </datalist>
        @if (c.cod_programa.touched && c.cod_programa.invalid) { <span class="falla">Exactamente 3 letras mayúsculas.</span> }
      </label>
      <label class="campo col-span-2">Nombre
        <input formControlName="nombre" />
        @if (c.nombre.touched && c.nombre.invalid) { <span class="falla">Obligatorio, hasta 60 caracteres.</span> }
      </label>
      <label class="campo">Semestre
        <input type="number" formControlName="semestre" />
        @if (c.semestre.touched && c.semestre.invalid) { <span class="falla">Entre 1 y 10.</span> }
      </label>
      <label class="campo">Estado
        <select formControlName="estado">
          @for (s of estados; track s) { <option [value]="s">{{ s }}</option> }
        </select>
      </label>
      <label class="col-span-2 flex items-center gap-2 text-xs text-slate-600">
        <input type="checkbox" [checked]="sinValidar()" (change)="sinValidar.set(!sinValidar())" />
        Enviar aunque el formulario sea inválido (para ver el 400 del ValidationPipe)
      </label>
      <div class="col-span-2 flex gap-2">
        <button type="submit" class="boton" [disabled]="(formulario.invalid && !sinValidar()) || enviando()">
          {{ editando() === null ? 'Crear' : 'Guardar cambios' }}
        </button>
        <button type="button" class="opcion" (click)="nuevo()">Limpiar</button>
      </div>
    </form>
  `,
  styles: `
    .opcion { border-radius: 9999px; border: 1px solid #cbd5e1; background: #fff; padding: .35rem .9rem; font-size: .85rem; font-weight: 600; color: #334155; }
    .accion { border-radius: .4rem; border: 1px solid #cbd5e1; padding: .15rem .55rem; font-size: .8rem; font-weight: 600; margin-right: .3rem; }
    .peligro { border-color: #fca5a5; color: #b91c1c; }
    .campo { display: grid; gap: .25rem; font-size: .85rem; font-weight: 600; color: #334155; }
    .campo input, .campo select { border: 1px solid #cbd5e1; border-radius: .5rem; padding: .4rem .6rem; font-weight: 400; }
    .falla { font-size: .75rem; color: #b91c1c; font-weight: 400; }
    .boton { border-radius: .5rem; background: #1e3a8a; color: #fff; padding: .5rem 1.2rem; font-weight: 600; }
    .boton:disabled { opacity: .4; }
    .estado { margin-top: .75rem; border-radius: .5rem; padding: .6rem .8rem; font-size: .9rem; font-family: ui-monospace, monospace; }
    .ok { background: #ecfdf5; color: #065f46; }
    .error { background: #fef2f2; color: #991b1b; }
  `,
})
export class NestEstudiantes {
  private readonly api = inject(NestApi);
  protected readonly sesion = inject(NestSesionService);

  protected readonly programas = PROGRAMAS;
  protected readonly estados = ESTADOS;

  /** La lista se pide al crear el componente y cada vez que se llama a reload(). */
  readonly lista = httpResource<Estudiante[]>(() => URL_ESTUDIANTES);

  readonly editando = signal<number | null>(null);
  readonly enviando = signal(false);
  readonly sinValidar = signal(false);
  readonly resultado = signal<Resultado | null>(null);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    id_estudiante: [9, [Validators.required, Validators.min(1)]],
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    cod_programa: ['DSW', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    semestre: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
    estado: ['ACTIVO'],
  });
  protected readonly c = this.formulario.controls;

  errorLista(): string {
    const e = this.lista.error();
    return e instanceof HttpErrorResponse ? describirError(e) : String(e);
  }

  editar(e: Estudiante): void {
    this.editando.set(e.id_estudiante);
    this.formulario.setValue({ ...e });
    this.c.id_estudiante.disable();   // la clave no se modifica: el DTO de PATCH no la acepta
  }

  nuevo(): void {
    this.editando.set(null);
    this.c.id_estudiante.enable();
    this.formulario.reset();
  }

  guardar(): void {
    const datos = this.formulario.getRawValue();
    const id = this.editando();
    this.enviando.set(true);
    if (id === null) {
      this.api.crear(datos).subscribe({
        next: (r) => this.exito(`${r.status} · Estudiante ${r.body?.id_estudiante} creado como «${r.body?.nombre}»`, true),
        error: (e) => this.fallo(e),
      });
    } else {
      const { id_estudiante: _, ...cambios } = datos;
      this.api.actualizar(id, cambios).subscribe({
        next: (r) => this.exito(`${r.status} · Estudiante ${id} actualizado: «${r.body?.nombre}», semestre ${r.body?.semestre}`, true),
        error: (e) => this.fallo(e),
      });
    }
  }

  borrar(e: Estudiante): void {
    if (!confirm(`¿Borrar al estudiante ${e.id_estudiante} · ${e.nombre}?`)) return;
    this.api.borrar(e.id_estudiante).subscribe({
      next: (r) => this.exito(`${r.status} · Estudiante ${e.id_estudiante} borrado`, false),
      error: (err) => this.fallo(err),
    });
  }

  private exito(texto: string, limpiar: boolean): void {
    this.enviando.set(false);
    this.resultado.set({ ok: true, texto });
    if (limpiar) this.nuevo();
    this.lista.reload();
  }

  private fallo(e: HttpErrorResponse): void {
    this.enviando.set(false);
    this.resultado.set({ ok: false, texto: describirError(e) });
  }
}
