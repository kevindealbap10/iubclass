// AuditoriaController · ruta GET /auditoria, solo para el rol docente.
// @Roles('docente') sobre la clase aplica a todos sus métodos: RolesGuard
// responde 403 a un usuario con rol estudiante.
//   GET /auditoria?limite=20  200 filas con usuario, operación y datos OLD/NEW
// DefaultValuePipe pone 50 si no llega ?limite; ParseIntPipe lo convierte a
// número y responde 400 si no es un entero.
import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query } from '@nestjs/common';
import { Roles } from '../comun/roles.decorator';
import { AuditoriaService } from './auditoria.service';

@Controller('auditoria')
@Roles('docente')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get()
  listar(@Query('limite', new DefaultValuePipe(50), ParseIntPipe) limite: number) {
    return this.auditoria.listar(limite);
  }
}
