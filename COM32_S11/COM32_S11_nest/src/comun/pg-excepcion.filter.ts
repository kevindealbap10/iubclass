// PgExcepcionFilter · última pieza del ciclo: convierte errores en respuestas.
// Un ExceptionFilter recibe cualquier excepción lanzada por un guard, un pipe,
// un controlador o un servicio, y decide el estado HTTP y el cuerpo.
// @Catch() sin argumentos atrapa todas las excepciones. Se registra como filtro
// global en main.ts (app.useGlobalFilters).
//
// Tres casos:
//   1. HttpException de Nest (401 del guard, 403 de roles, 400 del pipe,
//      404 del servicio): se respeta su estado y su mensaje.
//   2. Error de PostgreSQL: PGlite lo entrega con el SQLSTATE en err.code.
//      La tabla ESTADO_POR_CODIGO lo traduce al estado HTTP que corresponde.
//   3. Cualquier otro error: 500, con el detalle solo en la consola del
//      servidor (nunca se envía la traza al cliente).
// Cuerpo de todas las respuestas de error: { estado, mensaje, codigo?, detalle? }
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Response } from 'express';

const ESTADO_POR_CODIGO: Record<string, number> = {
  P0001: 422, // RAISE EXCEPTION de un disparador: regla de validación
  '23505': 409, // clave primaria o UNIQUE repetida
  '23503': 409, // clave foránea: la fila está referenciada o la referencia no existe
  '23514': 400, // restricción CHECK
  '23502': 400, // NOT NULL
  '22P02': 400, // valor con tipo inválido
  '22003': 400, // número fuera del rango del tipo
};

// Forma de los errores de PostgreSQL que entrega PGlite (solo lo que se usa).
interface ErrorPostgres {
  code: string;
  message: string;
  detail?: string;
}

function esErrorPostgres(err: unknown): err is ErrorPostgres {
  return typeof (err as ErrorPostgres)?.code === 'string' && (err as ErrorPostgres).code in ESTADO_POR_CODIGO;
}

@Catch()
export class PgExcepcionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errores');

  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (err instanceof HttpException) {
      const cuerpo = err.getResponse();
      // ValidationPipe entrega { message: [lista de errores] }; los demás, un texto.
      const mensaje = typeof cuerpo === 'string' ? cuerpo : (cuerpo as { message: unknown }).message;
      return res.status(err.getStatus()).json({ estado: err.getStatus(), mensaje });
    }

    if (esErrorPostgres(err)) {
      const estado = ESTADO_POR_CODIGO[err.code];
      return res.status(estado).json({ estado, mensaje: err.message, codigo: err.code, detalle: err.detail || undefined });
    }

    this.logger.error(err);
    return res.status(500).json({ estado: 500, mensaje: 'Error interno del servidor' });
  }
}
