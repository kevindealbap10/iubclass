// EstudiantesController · rutas /estudiantes (CRUD completo).
// Rol en el ciclo de la petición: cuando el controlador se ejecuta, la
// petición ya pasó por RegistroMiddleware, JwtAuthGuard (token válido),
// RolesGuard (rol suficiente) y los pipes (DTO e id validados). El
// controlador solo traduce HTTP a llamadas del servicio.
//   GET    /estudiantes      200 lista
//   GET    /estudiantes/:id  200 · 404
//   POST   /estudiantes      201 · 400 DTO · 409 duplicado · 422 disparador
//   PATCH  /estudiantes/:id  200 · 400 · 404 · 422
//   DELETE /estudiantes/:id  204 · 403 sin rol docente · 404 · 409 con matrículas
// ParseIntPipe convierte el :id de la URL (texto) a número y responde 400 si
// no es un entero.
import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { Roles } from '../comun/roles.decorator';
import { PeticionAutenticada } from '../auth/jwt-auth.guard';
import { ActualizarEstudianteDto } from './dto/actualizar-estudiante.dto';
import { CrearEstudianteDto } from './dto/crear-estudiante.dto';
import { EstudiantesService } from './estudiantes.service';

@Controller('estudiantes')
export class EstudiantesController {
  constructor(private readonly estudiantes: EstudiantesService) {}

  @Get()
  listar() {
    return this.estudiantes.listar();
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.estudiantes.obtener(id);
  }

  @Post()
  crear(@Body() datos: CrearEstudianteDto, @Req() req: PeticionAutenticada) {
    return this.estudiantes.crear(datos, req.usuario.correo);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: ActualizarEstudianteDto,
    @Req() req: PeticionAutenticada,
  ) {
    return this.estudiantes.actualizar(id, datos, req.usuario.correo);
  }

  // 204 No Content: el borrado fue exitoso y la respuesta no lleva cuerpo.
  @Delete(':id')
  @Roles('docente')
  @HttpCode(204)
  borrar(@Param('id', ParseIntPipe) id: number, @Req() req: PeticionAutenticada) {
    return this.estudiantes.borrar(id, req.usuario.correo);
  }
}
