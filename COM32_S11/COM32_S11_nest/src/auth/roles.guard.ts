// RolesGuard · segundo guard del ciclo: decide si el rol del usuario alcanza.
// Corre después de JwtAuthGuard (los guards globales se ejecutan en el orden
// en que se registran en AuthModule), de modo que req.usuario ya existe.
//   - Si la ruta no tiene @Roles(...), cualquier usuario autenticado pasa.
//   - Si lo tiene y el rol del token no está en la lista: 403 Forbidden.
// 401 significa «no sé quién es usted»; 403, «sé quién es y no tiene permiso».
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol, ROLES } from '../comun/roles.decorator';
import { PeticionAutenticada } from './jwt-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (!permitidos) return true;

    const { usuario } = contexto.switchToHttp().getRequest<PeticionAutenticada>();
    if (!permitidos.includes(usuario.rol)) {
      throw new ForbiddenException(
        `Esta ruta exige el rol ${permitidos.join(' o ')}; su rol es ${usuario.rol}`,
      );
    }
    return true;
  }
}
