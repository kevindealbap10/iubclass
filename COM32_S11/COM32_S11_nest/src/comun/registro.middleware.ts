// RegistroMiddleware · primera pieza del ciclo de la petición.
// Un middleware de Nest es una clase con el método use(req, res, next), igual
// que un middleware de Express. Corre antes que los guards, los pipes y el
// controlador, y no conoce la ruta de destino ni sus decoradores.
// Este middleware no responde: anota la hora de llegada y, cuando la respuesta
// termina (evento 'finish' de Express), escribe una línea con el método, la
// ruta, el estado HTTP, los milisegundos y el usuario autenticado. El usuario
// ya existe en ese momento porque JwtAuthGuard lo guardó en req.usuario.
// Se aplica a todas las rutas en AppModule.configure().
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { PeticionAutenticada } from '../auth/jwt-auth.guard';

@Injectable()
export class RegistroMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const inicio = Date.now();
    res.on('finish', () => {
      const quien = (req as PeticionAutenticada).usuario?.correo ?? 'sin usuario';
      const ms = Date.now() - inicio;
      this.logger.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms} ms) ${quien}`);
    });
    next();
  }
}
