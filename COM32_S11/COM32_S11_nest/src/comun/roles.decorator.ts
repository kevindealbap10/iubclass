// Decorador @Roles(...) · declara qué roles pueden usar una ruta.
// Rol en el ciclo de la petición: guarda la lista de roles como metadato;
// RolesGuard la lee después de que JwtAuthGuard identificó al usuario y
// responde 403 si el rol del token no está en la lista.
// Uso: @Roles('docente') encima de @Delete(':id').
import { SetMetadata } from '@nestjs/common';

export type Rol = 'docente' | 'estudiante';

export const ROLES = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES, roles);
