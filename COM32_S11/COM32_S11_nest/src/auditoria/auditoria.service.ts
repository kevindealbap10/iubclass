// AuditoriaService · lectura de la tabla auditoria.
// Rol en el ciclo de la petición: lo llama AuditoriaController. Solo lee:
// las filas de auditoria las escribe el disparador trg_estudiantes_auditar
// dentro de PostgreSQL, nunca el código de la aplicación.
import { Injectable } from '@nestjs/common';
import { DbService } from '../db/db.service';

export interface FilaAuditoria {
  id_auditoria: number;
  tabla: string;
  operacion: 'INSERT' | 'UPDATE' | 'DELETE';
  clave: string;
  datos_antes: Record<string, unknown> | null;
  datos_despues: Record<string, unknown> | null;
  usuario: string;
  fecha: Date;
}

@Injectable()
export class AuditoriaService {
  constructor(private readonly db: DbService) {}

  // Las más recientes primero.
  listar(limite: number) {
    return this.db.consulta<FilaAuditoria>(
      'SELECT * FROM auditoria ORDER BY id_auditoria DESC LIMIT $1',
      [limite],
    );
  }
}
