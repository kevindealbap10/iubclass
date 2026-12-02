// Decorador @Publico() · marca una ruta que no exige token.
// Rol en el ciclo de la petición: no ejecuta nada por sí mismo. Guarda un
// metadato (ES_PUBLICO = true) sobre el método o la clase, y JwtAuthGuard lo
// lee con Reflector antes de pedir el encabezado Authorization.
// Uso: @Publico() encima de @Post('login').
import { SetMetadata } from '@nestjs/common';

export const ES_PUBLICO = 'esPublico';
export const Publico = () => SetMetadata(ES_PUBLICO, true);
