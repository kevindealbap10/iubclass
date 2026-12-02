// DbService · acceso a la base de datos PGlite.
// Rol en el ciclo de la petición: es lo último que corre antes de PostgreSQL.
// Los servicios de estudiantes, auditoría y autenticación lo reciben por
// inyección de dependencias (constructor) y nunca abren la base por su cuenta.
//
// PGlite es PostgreSQL compilado a WebAssembly: corre dentro del mismo proceso
// de Node, sin servidor aparte ni puerto TCP. Por eso funciona en StackBlitz.
//   db.dir (DB_DIR en .env) = ./datos/pglite  base guardada en disco (por defecto)
//                           = memoria         base en memoria: se pierde al
//                                             detener el proceso (pruebas e2e)
//
// Dos métodos públicos:
//   consulta(sql, params)        una sentencia; devuelve las filas
//   comoUsuario(correo, trabajo) abre una transacción, declara el usuario con
//                                set_config('app.usuario', correo, true) y
//                                ejecuta las sentencias de trabajo. El
//                                disparador de auditoría lee ese valor.
//                                Si algo falla, la transacción se revierte
//                                completa, incluida la fila de auditoría.
//
// Ver la base con un cliente gráfico (DBeaver, pgAdmin, psql):
//   db.pgPuerto (PG_PUERTO en .env, por defecto 5433) abre el protocolo de PostgreSQL en
//   127.0.0.1:5433 sobre la MISMA base que usa la API (pglite-socket).
//   Conexión: host 127.0.0.1 · puerto 5433 · base postgres · usuario postgres ·
//   sin contraseña · SSL desactivado. PG_PUERTO=0 lo desactiva.
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PGlite } from '@electric-sql/pglite';
import { Configuracion } from '../config/configuracion';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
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
  private socket?: PGLiteSocketServer;

  constructor(private readonly config: ConfigService<Configuracion, true>) {}

  // Nest llama a onModuleInit antes de aceptar peticiones.
  async onModuleInit() {
    const dir = this.config.get('db.dir', { infer: true });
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
    } else {
      for (const archivo of ARCHIVOS_SQL) {
        await this.db.exec(readFileSync(join(CARPETA_SQL, archivo), 'utf8'));
      }
      this.logger.log(`Base PGlite creada en ${dir} con ${ARCHIVOS_SQL.join(', ')}`);
    }
    await this.abrirPuertoPostgres(dir);
  }

  // Expone la misma base por el protocolo de PostgreSQL para verla con DBeaver.
  // No se abre en las pruebas (base en memoria) ni con PG_PUERTO=0.
  private async abrirPuertoPostgres(dir: string) {
    const puerto = this.config.get('db.pgPuerto', { infer: true });
    if (!puerto || dir === 'memoria') return;
    try {
      this.socket = new PGLiteSocketServer({ db: this.db, port: puerto, host: '127.0.0.1' });
      await this.socket.start();
      this.logger.log(`PostgreSQL para DBeaver en 127.0.0.1:${puerto} (usuario postgres, sin contraseña)`);
    } catch (e) {
      this.logger.warn(`No se abrió el puerto ${puerto} para clientes gráficos: ${(e as Error).message}`);
    }
  }

  async onModuleDestroy() {
    await this.socket?.stop();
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
