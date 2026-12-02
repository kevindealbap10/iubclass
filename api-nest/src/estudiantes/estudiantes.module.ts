// EstudiantesModule · agrupa el controlador y el servicio del CRUD.
// Un módulo de Nest declara qué controladores atienden rutas y qué
// proveedores (servicios) se pueden inyectar. DbService llega sin importarlo
// aquí porque DbModule es global.
import { Module } from '@nestjs/common';
import { EstudiantesController } from './estudiantes.controller';
import { EstudiantesService } from './estudiantes.service';

@Module({
  controllers: [EstudiantesController],
  providers: [EstudiantesService],
})
export class EstudiantesModule {}
