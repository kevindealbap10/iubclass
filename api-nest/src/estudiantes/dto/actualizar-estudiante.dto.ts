// ActualizarEstudianteDto · forma del cuerpo de PATCH /estudiantes/:id.
// PATCH modifica solo los campos enviados: todos son opcionales (@IsOptional),
// pero el que llegue debe cumplir las mismas reglas que al crear.
// id_estudiante no aparece: la clave no se modifica, y si el cliente la envía,
// forbidNonWhitelisted responde 400.
import { IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { ESTADOS } from './crear-estudiante.dto';

export class ActualizarEstudianteDto {
  @IsOptional()
  @IsString({ message: 'nombre debe ser texto' })
  @Length(1, 60, { message: 'nombre debe tener entre 1 y 60 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'cod_programa debe ser texto' })
  @Length(3, 3, { message: 'cod_programa debe tener exactamente 3 caracteres' })
  cod_programa?: string;

  @IsOptional()
  @IsInt({ message: 'semestre debe ser un número entero' })
  @Min(1, { message: 'semestre debe estar entre 1 y 10' })
  @Max(10, { message: 'semestre debe estar entre 1 y 10' })
  semestre?: number;

  @IsOptional()
  @IsIn(ESTADOS, { message: `estado debe ser uno de: ${ESTADOS.join(', ')}` })
  estado?: string;
}
