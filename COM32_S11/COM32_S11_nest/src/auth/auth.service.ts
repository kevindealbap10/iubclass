// AuthService · lógica de inicio de sesión y registro.
// Rol en el ciclo de la petición: lo llama AuthController después de que el
// pipe validó el cuerpo. Consulta la tabla usuarios con DbService, compara la
// clave con bcryptjs y firma el token con JwtService.
//
// Carga (payload) del token: { sub: id, correo, rol, iat, exp }
//   sub  identificador del usuario (nombre estándar del campo en JWT)
//   iat  fecha de emisión; exp  fecha de vencimiento (JWT_MINUTOS después)
// El token va firmado con HS256 y JWT_SECRETO: quien altere la carga
// invalida la firma, y JwtAuthGuard lo rechaza con 401.
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Rol } from '../comun/roles.decorator';
import { DbService } from '../db/db.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from './dto/registro.dto';

export interface CargaToken {
  sub: number;
  correo: string;
  rol: Rol;
}

interface FilaUsuario {
  id: number;
  correo: string;
  hash: string;
  rol: Rol;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DbService,
    private readonly jwt: JwtService,
  ) {}

  async login({ correo, clave }: LoginDto) {
    const [usuario] = await this.db.consulta<FilaUsuario>(
      'SELECT id, correo, hash, rol FROM usuarios WHERE correo = $1',
      [correo.toLowerCase()],
    );
    // El mismo mensaje para correo inexistente y clave errada: así la API no
    // revela qué correos están registrados.
    if (!usuario || !(await bcrypt.compare(clave, usuario.hash))) {
      throw new UnauthorizedException('Correo o clave incorrectos');
    }
    const carga: CargaToken = { sub: usuario.id, correo: usuario.correo, rol: usuario.rol };
    return {
      access_token: await this.jwt.signAsync(carga),
      usuario: { correo: usuario.correo, rol: usuario.rol },
    };
  }

  // Un correo repetido viola la restricción UNIQUE (SQLSTATE 23505) y
  // PgExcepcionFilter responde 409.
  async registro({ correo, clave }: RegistroDto) {
    const hash = await bcrypt.hash(clave, 10);
    const [usuario] = await this.db.consulta<{ correo: string; rol: Rol }>(
      "INSERT INTO usuarios (correo, hash, rol) VALUES ($1, $2, 'estudiante') RETURNING correo, rol",
      [correo.toLowerCase(), hash],
    );
    return usuario;
  }
}
