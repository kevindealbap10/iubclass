// EstudiantesService · consultas SQL del CRUD de estudiantes.
// Rol en el ciclo de la petición: lo llama EstudiantesController con datos ya
// validados por el pipe y con el correo del usuario autenticado.
//   - Las lecturas usan db.consulta.
//   - Las escrituras usan db.comoUsuario(correo, ...): una transacción que
//     declara el usuario para el disparador de auditoría.
// Los valores siempre viajan como parámetros ($1, $2...), nunca concatenados
// en el texto SQL: así no hay inyección de SQL.
// Las reglas de datos no se programan aquí: las aplica el disparador
// trg_estudiantes_validar, y PgExcepcionFilter traduce su error a 422.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { ActualizarEstudianteDto } from './dto/actualizar-estudiante.dto';
import { CrearEstudianteDto } from './dto/crear-estudiante.dto';

export interface Estudiante {
  id_estudiante: number;
  nombre: string;
  cod_programa: string;
  semestre: number;
  estado: string;
}

// Columnas que PATCH puede modificar. Solo estos nombres llegan al texto SQL.
const EDITABLES = ['nombre', 'cod_programa', 'semestre', 'estado'] as const;

@Injectable()
export class EstudiantesService {
  constructor(private readonly db: DbService) {}

  listar() {
    return this.db.consulta<Estudiante>('SELECT * FROM estudiantes ORDER BY id_estudiante');
  }

  async obtener(id: number) {
    const [fila] = await this.db.consulta<Estudiante>(
      'SELECT * FROM estudiantes WHERE id_estudiante = $1',
      [id],
    );
    if (!fila) throw new NotFoundException(`No existe el estudiante ${id}`);
    return fila;
  }

  // RETURNING * devuelve la fila tal como quedó escrita: con el nombre que
  // normalizó el disparador BEFORE y el estado por defecto si no se envió.
  async crear(datos: CrearEstudianteDto, correo: string) {
    const { id_estudiante, nombre, cod_programa, semestre, estado = 'ACTIVO' } = datos;
    const [fila] = await this.db.comoUsuario(correo, (consulta) =>
      consulta<Estudiante>(
        `INSERT INTO estudiantes (id_estudiante, nombre, cod_programa, semestre, estado)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [id_estudiante, nombre, cod_programa, semestre, estado],
      ),
    );
    return fila;
  }

  // Arma el SET solo con los campos enviados: { semestre: 2 } produce
  // UPDATE estudiantes SET semestre = $1 WHERE id_estudiante = $2
  async actualizar(id: number, datos: ActualizarEstudianteDto, correo: string) {
    const campos = EDITABLES.filter((c) => datos[c] !== undefined);
    if (campos.length === 0) {
      throw new BadRequestException(`Envíe al menos uno de: ${EDITABLES.join(', ')}`);
    }
    const asignaciones = campos.map((c, i) => `${c} = $${i + 1}`).join(', ');
    const valores = campos.map((c) => datos[c]);
    const [fila] = await this.db.comoUsuario(correo, (consulta) =>
      consulta<Estudiante>(
        `UPDATE estudiantes SET ${asignaciones} WHERE id_estudiante = $${campos.length + 1} RETURNING *`,
        [...valores, id],
      ),
    );
    if (!fila) throw new NotFoundException(`No existe el estudiante ${id}`);
    return fila;
  }

  // Si el estudiante tiene matrículas, la clave foránea lo impide (23503 -> 409).
  async borrar(id: number, correo: string) {
    const [fila] = await this.db.comoUsuario(correo, (consulta) =>
      consulta<Estudiante>('DELETE FROM estudiantes WHERE id_estudiante = $1 RETURNING *', [id]),
    );
    if (!fila) throw new NotFoundException(`No existe el estudiante ${id}`);
  }
}
