// main.ts · punto de entrada: crea la aplicación Nest y la pone a escuchar.
// Aquí se registran las piezas globales del ciclo de la petición:
//   ValidationPipe     valida y transforma el cuerpo con los DTO
//                      whitelist             descarta campos no declarados
//                      forbidNonWhitelisted  y, además, responde 400 si llegan
//                      transform             entrega instancias del DTO
//   PgExcepcionFilter  convierte cualquier error en la respuesta JSON
//   public/            archivos estáticos: la consola de pruebas en /
// Los guards globales se registran en AuthModule y el middleware en AppModule.
// configurar() se exporta para que las pruebas e2e usen la misma configuración.
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { PgExcepcionFilter } from './comun/pg-excepcion.filter';
import { Configuracion, SECRETO_DESARROLLO } from './config/configuracion';

export function configurar(app: NestExpressApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new PgExcepcionFilter());
  app.useStaticAssets(join(__dirname, '..', 'public'));
  return app;
}

async function iniciar() {
  const logger = new Logger('main');
  const app = configurar(await NestFactory.create<NestExpressApplication>(AppModule));
  app.enableShutdownHooks(); // cierra PGlite con orden al detener el servidor (Ctrl+C)
  // ConfigModule ya leyó .env: los valores se piden a ConfigService, como Environment en Spring.
  const config = app.get<ConfigService<Configuracion, true>>(ConfigService);
  if (config.get('jwt.secreto', { infer: true }) === SECRETO_DESARROLLO) {
    logger.warn('No hay JWT_SECRETO en .env: se usa el secreto de desarrollo del laboratorio');
  }
  const puerto = config.get('servidor.puerto', { infer: true }); // 3001: destino del proxy /nest; 3000 es npm run api
  await app.listen(puerto);
  logger.log(`Servidor COM30 S11 (NestJS) escuchando en http://localhost:${puerto}`);
}

// Solo arranca el servidor si se ejecuta este archivo (no al importarlo en las pruebas).
if (require.main === module) {
  void iniciar();
}
