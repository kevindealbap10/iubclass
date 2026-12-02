// CrearEstudianteDto · forma del cuerpo de POST /estudiantes.
// Rol en el ciclo de la petición: el ValidationPipe global revisa el cuerpo
// contra estos decoradores antes de llamar al controlador. Responde 400 si
// falta un campo, si un tipo no coincide o si llega un campo no declarado.
//
// Reparto de las validaciones:
//   - forma y rango (tipo, longitud, 1 a 10): este DTO, antes de tocar la base;
//   - reglas de datos (nombre normalizado con nombre y apellido): el disparador
//     BEFORE en PostgreSQL, que protege la tabla aunque se escriba sin la API;
//   - unicidad y referencias (id repetido, programa inexistente): las
//     restricciones PRIMARY KEY y FOREIGN KEY de la tabla.
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export const ESTADOS = ['ACTIVO', 'RETIRADO', 'APLAZADO'];

export class CrearEstudianteDto {
  @IsInt({ message: 'id_estudiante debe ser un número entero' })
  @Min(1, { message: 'id_estudiante debe ser mayor que 0' })
  id_estudiante: number;

  @IsString({ message: 'nombre debe ser texto' })
  @Length(1, 60, { message: 'nombre debe tener entre 1 y 60 caracteres' })
  nombre: string;

  @IsString({ message: 'cod_programa debe ser texto' })
  @Length(3, 3, { message: 'cod_programa debe tener exactamente 3 caracteres' })
  cod_programa: string;

  @IsInt({ message: 'semestre debe ser un número entero' })
  @Min(1, { message: 'semestre debe estar entre 1 y 10' })
  @Max(10, { message: 'semestre debe estar entre 1 y 10' })
  semestre: number;

  @IsOptional()
  @IsIn(ESTADOS, { message: `estado debe ser uno de: ${ESTADOS.join(', ')}` })
  estado?: string;
}
