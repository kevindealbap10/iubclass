// LoginDto · forma del cuerpo de POST /auth/login.
// Rol en el ciclo de la petición: el ValidationPipe global convierte el JSON
// recibido en una instancia de esta clase y comprueba cada decorador de
// class-validator. Si alguno falla, responde 400 y el controlador no se ejecuta.
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'correo debe ser un correo electrónico válido' })
  correo: string;

  @IsString({ message: 'clave debe ser texto' })
  @MinLength(1, { message: 'clave es obligatoria' })
  clave: string;
}
