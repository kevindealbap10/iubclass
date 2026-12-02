// RegistroDto · forma del cuerpo de POST /auth/registro.
// El ValidationPipe exige un correo válido y una clave de 8 a 72 caracteres
// (72 es el límite de bcrypt: lo que pase de ahí no se tiene en cuenta).
// El rol no se recibe: todo usuario registrado por la API es estudiante.
// Si el cliente envía "rol", forbidNonWhitelisted responde 400.
import { IsEmail, IsString, Length } from 'class-validator';

export class RegistroDto {
  @IsEmail({}, { message: 'correo debe ser un correo electrónico válido' })
  correo: string;

  @IsString({ message: 'clave debe ser texto' })
  @Length(8, 72, { message: 'clave debe tener entre 8 y 72 caracteres' })
  clave: string;
}
