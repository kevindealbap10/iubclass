// Reinicio de la base de datos · npm run db:reiniciar
// Borra la carpeta de PGlite (DB_DIR, por defecto ./datos/pglite) y vuelve a
// crear la base con sql/01 a sql/04: tablas, disparadores, usuarios y semilla.
// Detenga el servidor antes de ejecutarlo: dos procesos no pueden abrir la
// misma carpeta de PGlite a la vez.
import { PGlite } from '@electric-sql/pglite';
import { config } from 'dotenv';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';

config({ quiet: true });
const dir = process.env.DB_DIR || './datos/pglite';
if (dir === 'memoria') {
  console.log('DB_DIR=memoria: la base en memoria se crea de nuevo cada vez que arranca el servidor.');
  process.exit(0);
}

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const db = new PGlite(dir);
for (const archivo of ['01_esquema.sql', '02_disparadores.sql', '03_usuarios.sql', '04_semilla.sql']) {
  await db.exec(readFileSync(new URL(`../sql/${archivo}`, import.meta.url), 'utf8'));
  console.log(`Ejecutado sql/${archivo}`);
}
const { rows } = await db.query(`
  SELECT (SELECT COUNT(*) FROM estudiantes) AS estudiantes,
         (SELECT COUNT(*) FROM usuarios)    AS usuarios,
         (SELECT COUNT(*) FROM auditoria)   AS auditoria`);
console.log(`Base recreada en ${dir}:`, rows[0]);
await db.close();
