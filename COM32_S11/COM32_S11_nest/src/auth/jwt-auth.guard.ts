// JwtAuthGuard · primer guard del ciclo: decide si la petición tiene un token válido.
// Un guard es una clase con canActivate(contexto). Corre después del
// middleware y antes del pipe y del controlador. A diferencia del middleware,
// conoce la ruta de destino y puede leer sus decoradores (@Publico, @Roles).
// Se registra como guard global (APP_GUARD) en AuthModule: protege todas las
// rutas salvo las marcadas con @Publico().
//
// Pasos. Si alguno falla, lanza UnauthorizedException (401) y la ruta no corre:
//   1. Si la ruta tiene @Publico(), deja pasar sin revisar nada.
//   2. Debe venir el encabezado  Authorization: Bearer <token>
//   3. JwtService.verifyAsync comprueba la firma HS256 con JWT_SECRETO y el
//      vencimiento (exp). Distingue token vencido, firma alterada y token
//      mal formado para que el mensaje diga la causa.
//   4. Guarda { id, correo, rol } en req.usuario para el resto del ciclo.
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JsonWebTokenError, JwtService, TokenExpiredError } from '@nestjs/jwt';
import { Request } from 'express';
import { ES_PUBLICO } from '../comun/publico.decorator';
import { Rol } from '../comun/roles.decorator';
import { CargaToken } from './auth.service';

// Petición de Express con el usuario que deja este guard.
export interface PeticionAutenticada extends Request {
  usuario: { id: number; correo: string; rol: Rol };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    // 1 · getAllAndOverride busca el metadato primero en el método y luego en la clase.
    const esPublico = this.reflector.getAllAndOverride<boolean>(ES_PUBLICO, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (esPublico) return true;

    // 2
    const req = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    const [esquema, token] = (req.headers.authorization ?? '').split(' ');
    if (esquema !== 'Bearer' || !token) {
      throw new UnauthorizedException('Falta el encabezado Authorization: Bearer <token>');
    }

    // 3
    let carga: CargaToken;
    try {
      carga = await this.jwt.verifyAsync<CargaToken>(token);
    } catch (err) {
      if (err instanceof TokenExpiredError) {
        throw new UnauthorizedException('Token vencido: inicie sesión de nuevo');
      }
      if (err instanceof JsonWebTokenError && err.message === 'invalid signature') {
        throw new UnauthorizedException('Token inválido: la firma no coincide');
      }
      throw new UnauthorizedException('Token mal formado');
    }

    // 4
    req.usuario = { id: carga.sub, correo: carga.correo, rol: carga.rol };
    return true;
  }
}
