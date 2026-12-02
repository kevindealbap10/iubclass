// AppModule · módulo raíz: reúne los módulos de la aplicación.
// NestFactory.create(AppModule) en main.ts parte de aquí para crear todas las
// clases y resolver sus dependencias (inyección de dependencias).
//   ConfigModule      lee .env (y config/aplicacion.yml) y ofrece ConfigService a todos
//   DbModule          base PGlite, global
//   AuthModule        login, registro, perfil y los guards globales
//   EstudiantesModule CRUD de estudiantes
//   AuditoriaModule   lectura de auditoria
// configure() aplica RegistroMiddleware a todas las rutas: es la primera pieza
// del ciclo de cada petición.
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuracion from './config/configuracion';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { AuthModule } from './auth/auth.module';
import { RegistroMiddleware } from './comun/registro.middleware';
import { DbModule } from './db/db.module';
import { EstudiantesModule } from './estudiantes/estudiantes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, envFilePath: '.env', load: [configuracion] }),
    DbModule,
    AuthModule,
    EstudiantesModule,
    AuditoriaModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RegistroMiddleware).forRoutes('*');
  }
}
