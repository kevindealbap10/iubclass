// AuthModule · autenticación con JWT y los dos guards globales.
// JwtModule.registerAsync lee JWT_SECRETO y JWT_MINUTOS cuando la aplicación
// arranca (después de cargar .env en main.ts), no cuando se importa el archivo.
//
// APP_GUARD registra un guard para TODAS las rutas de la aplicación.
// El orden de la lista es el orden de ejecución:
//   1. JwtAuthGuard  ¿hay un token válido?          (401 si no)
//   2. RolesGuard    ¿el rol alcanza para la ruta?  (403 si no)
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

// Solo para el laboratorio: si no existe .env, la aplicación arranca con este
// secreto y main.ts muestra una advertencia. En producción el secreto nunca va
// en el código.
export const SECRETO_DESARROLLO = 'secreto-de-desarrollo-com32-s11';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRETO || SECRETO_DESARROLLO,
        signOptions: { algorithm: 'HS256', expiresIn: `${Number(process.env.JWT_MINUTOS) || 30}m` },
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
