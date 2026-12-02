// AuthModule · autenticación con JWT y los dos guards globales.
// JwtModule.registerAsync pide el secreto y los minutos a ConfigService cuando
// la aplicación arranca (jwt.secreto y jwt.minutos de config/configuracion.ts).
//
// APP_GUARD registra un guard para TODAS las rutas de la aplicación.
// El orden de la lista es el orden de ejecución:
//   1. JwtAuthGuard  ¿hay un token válido?          (401 si no)
//   2. RolesGuard    ¿el rol alcanza para la ruta?  (403 si no)
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { Configuracion } from '../config/configuracion';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';


@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Configuracion, true>) => ({
        secret: config.get('jwt.secreto', { infer: true }),
        signOptions: { algorithm: 'HS256', expiresIn: `${config.get('jwt.minutos', { infer: true })}m` },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
