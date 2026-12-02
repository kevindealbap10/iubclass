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
import { config } from 'dotenv';
import { join } from 'node:path';
import { AppModule } from './app.module';
import { PgExcepcionFilter } from './comun/pg-excepcion.filter';

export function configurar(app: NestExpressApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new PgExcepcionFilter());
  app.useStaticAssets(join(__dirname, '..', 'public'));
  return app;
}

async function iniciar() {
  config({ quiet: true }); // lee .env si existe
  const logger = new Logger('main');
  if (!process.env.JWT_SECRETO) {
    logger.warn('No hay JWT_SECRETO en .env: se usa el secreto de desarrollo del laboratorio');
  }
  const app = configurar(await NestFactory.create<NestExpressApplication>(AppModule));
  app.enableShutdownHooks(); // cierra PGlite con orden al detener el servidor (Ctrl+C)
  const puerto = Number(process.env.PORT) || 3001; // 3001: el proxy /nest de ng serve apunta aquí; 3000 es npm run api
  await app.listen(puerto);
  logger.log(`Servidor COM30 S11 (NestJS) escuchando en http://localhost:${puerto}`);
}

// Solo arranca el servidor si se ejecuta este archivo (no al importarlo en las pruebas).
if (require.main === module) {
  void iniciar();
}
