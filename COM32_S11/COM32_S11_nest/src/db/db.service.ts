// DbService · acceso a la base de datos PGlite.
// Rol en el ciclo de la petición: es lo último que corre antes de PostgreSQL.
// Los servicios de estudiantes, auditoría y autenticación lo reciben por
// inyección de dependencias (constructor) y nunca abren la base por su cuenta.
//
// PGlite es PostgreSQL compilado a WebAssembly: corre dentro del mismo proceso
// de Node, sin servidor aparte ni puerto TCP. Por eso funciona en StackBlitz.
//   DB_DIR=./datos/pglite  base guardada en disco (valor por defecto)
//   DB_DIR=memoria         base en memoria: se pierde al detener el proceso
//                          (la usan las pruebas e2e)
//
// Dos métodos públicos:
//   consulta(sql, params)        una sentencia; devuelve las filas
//   comoUsuario(correo, trabajo) abre una transacción, declara el usuario con
//                                set_config('app.usuario', correo, true) y
//                                ejecuta las sentencias de trabajo. El
//                                disparador de auditoría lee ese valor.
//                                Si algo falla, la transacción se revierte
//                                completa, incluida la fila de auditoría.
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PGlite } from '@electric-sql/pglite';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Función que ejecuta una sentencia con parámetros $1, $2... y devuelve las filas.
export type Consulta = <T>(sql: string, params?: unknown[]) => Promise<T[]>;

// Archivos SQL que crean la base, en orden. La carpeta sql/ está dos niveles
// arriba tanto de src/db (ts-node) como de dist/db (código compilado).
const CARPETA_SQL = join(__dirname, '..', '..', 'sql');
const ARCHIVOS_SQL = ['01_esquema.sql', '02_disparadores.sql', '03_usuarios.sql', '04_semilla.sql'];

@Injectable()
export class DbService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('DbService');
  private db: PGlite;

  // Nest llama a onModuleInit antes de aceptar peticiones.
  async onModuleInit() {
    const dir = process.env.DB_DIR || './datos/pglite';
    if (dir === 'memoria') {
      this.db = new PGlite();
    } else {
      mkdirSync(dir, { recursive: true });
      this.db = new PGlite(dir);
    }
    await this.db.waitReady;

    const [{ existe }] = await this.consulta<{ existe: boolean }>(
      "SELECT to_regclass('public.estudiantes') IS NOT NULL AS existe",
    );
    if (existe) {
      this.logger.log(`Base PGlite abierta en ${dir}`);
      return;
    }
    for (const archivo of ARCHIVOS_SQL) {
      await this.db.exec(readFileSync(join(CARPETA_SQL, archivo), 'utf8'));
    }
    this.logger.log(`Base PGlite creada en ${dir} con ${ARCHIVOS_SQL.join(', ')}`);
  }

  async onModuleDestroy() {
    await this.db.close();
  }

  consulta: Consulta = async (sql, params = []) => {
    const resultado = await this.db.query(sql, params);
    return resultado.rows as never[];
  };

  comoUsuario<T>(correo: string, trabajo: (consulta: Consulta) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.query("SELECT set_config('app.usuario', $1, true)", [correo]);
      return trabajo(async (sql, params = []) => (await tx.query(sql, params)).rows as never[]);
    });
  }
}
