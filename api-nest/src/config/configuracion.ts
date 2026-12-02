// configuracion.ts · configuración tipada de la API.
// Equivalente a @ConfigurationProperties de Spring: agrupa las propiedades por
// tema (servidor, db, jwt) y las entrega con su tipo. Los demás archivos no leen
// process.env: piden el valor a ConfigService, que se inyecta por constructor.
//   this.config.get('db.dir')        ≈  @Value("${db.dir}") en Spring
//
// De dónde sale cada valor, de mayor a menor prioridad (igual que en Spring,
// donde una variable de entorno pisa a application.yml):
//   1. variables de entorno del sistema   PORT=3005 npm run start:dev
//   2. archivo .env                       lo carga ConfigModule al arrancar
//   3. archivo config/aplicacion.yml      opcional, al estilo application.yml
//   4. valores por defecto de este archivo
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';

export interface Configuracion {
  servidor: { puerto: number };
  db: { dir: string; pgPuerto: number };
  jwt: { secreto: string; minutos: number };
}

// Solo para el laboratorio: si no hay JWT_SECRETO, se firma con este valor y
// main.ts muestra una advertencia. En producción el secreto nunca va en el código.
export const SECRETO_DESARROLLO = 'secreto-de-desarrollo-com30-s11';

type Yml = Partial<{ servidor: Partial<Configuracion['servidor']>; db: Partial<Configuracion['db']>; jwt: Partial<Configuracion['jwt']> }>;

function leerYml(): Yml {
  const ruta = join(process.cwd(), 'config', 'aplicacion.yml');
  return existsSync(ruta) ? ((load(readFileSync(ruta, 'utf8')) as Yml) ?? {}) : {};
}

function numero(nombre: string, valor: unknown): number {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 0) throw new Error(`Configuración inválida: ${nombre}=${String(valor)} debe ser un entero`);
  return n;
}

export default (): Configuracion => {
  const y = leerYml();
  const e = process.env;
  return {
    servidor: { puerto: numero('PORT', e.PORT ?? y.servidor?.puerto ?? 3001) }, // 3001: destino del proxy /nest
    db: {
      dir: e.DB_DIR ?? y.db?.dir ?? './datos/pglite',
      pgPuerto: numero('PG_PUERTO', e.PG_PUERTO ?? y.db?.pgPuerto ?? 5433),
    },
    jwt: {
      secreto: e.JWT_SECRETO ?? y.jwt?.secreto ?? SECRETO_DESARROLLO,
      minutos: numero('JWT_MINUTOS', e.JWT_MINUTOS ?? y.jwt?.minutos ?? 30),
    },
  };
};
