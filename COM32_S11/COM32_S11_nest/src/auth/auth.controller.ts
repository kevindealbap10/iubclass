// AuthController · rutas /auth.
// Rol en el ciclo de la petición: recibe la petición cuando ya pasó el
// middleware, los guards y el pipe; delega en AuthService y devuelve el
// resultado, que Nest serializa como JSON.
//   POST /auth/login     @Publico  200 { access_token, usuario }  · 401
//   POST /auth/registro  @Publico  201 { correo, rol }            · 400 · 409
//   GET  /auth/perfil    token     200 { correo, rol }            · 401
import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { Publico } from '../comun/publico.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from './dto/registro.dto';
import { PeticionAutenticada } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Nest responde 201 a todo POST; el inicio de sesión no crea nada: 200.
  @Publico()
  @Post('login')
  @HttpCode(200)
  login(@Body() datos: LoginDto) {
    return this.auth.login(datos);
  }

  @Publico()
  @Post('registro')
  registro(@Body() datos: RegistroDto) {
    return this.auth.registro(datos);
  }

  // req.usuario lo dejó JwtAuthGuard a partir del token verificado.
  @Get('perfil')
  perfil(@Req() req: PeticionAutenticada) {
    return { correo: req.usuario.correo, rol: req.usuario.rol };
  }
}
