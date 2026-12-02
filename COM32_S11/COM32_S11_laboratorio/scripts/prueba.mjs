// Recorrido de prueba del ejemplo de clase (estudiantes).
// Uso: con el servidor en marcha (npm start), en otra terminal: npm run prueba
// Lee PRUEBA_EMAIL y PRUEBA_PASSWORD del archivo .env. Cada línea muestra la
// petición, el estado HTTP obtenido y un resumen de la respuesta.
import '../src/config.js';

const BASE = process.env.PRUEBA_BASE ?? `http://localhost:${process.env.PORT || 3000}`;
let token = '';

async function pedir(etiqueta, metodo, ruta, { cuerpo, auth = 'token' } = {}) {
  const encabezados = { 'Content-Type': 'application/json' };
  if (auth === 'token') encabezados.Authorization = `Bearer ${token}`;
  else if (auth) encabezados.Authorization = auth;
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: encabezados,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  let datos = texto;
  try { datos = JSON.parse(texto); } catch { /* respuesta vacía (204) */ }
  let resumen = Array.isArray(datos) ? `${datos.length} fila(s)` : JSON.stringify(datos);
  if (resumen.length > 110) resumen = resumen.slice(0, 107) + '...';
  console.log(`${etiqueta} ${metodo.padEnd(6)} ${ruta.padEnd(30)} -> ${r.status} ${resumen}`);
  return datos;
}

// 1 · Sin token o con token mal formado: 401
await pedir('E01', 'GET', '/api/estudiantes', { auth: null });
await pedir('E02', 'GET', '/api/estudiantes', { auth: 'Bearer abc' });

// 2 · Inicio de sesión
const sesion = await pedir('E03', 'POST', '/auth/login', {
  auth: null,
  cuerpo: { email: process.env.PRUEBA_EMAIL, password: process.env.PRUEBA_PASSWORD },
});
token = sesion.access_token ?? '';
if (!token) {
  console.log('Sin token: revise PRUEBA_EMAIL y PRUEBA_PASSWORD en .env');
  process.exit(1);
}
const alterado = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
await pedir('E04', 'GET', '/api/estudiantes', { auth: `Bearer ${alterado}` });
await pedir('E05', 'GET', '/auth/yo');

// 3 · CRUD con los disparadores en acción
await pedir('E06', 'GET', '/api/estudiantes?programa=DSW');
await pedir('E07', 'POST', '/api/estudiantes', {
  cuerpo: { id_estudiante: 9, nombre: '  Estudiante   de   Prueba ', cod_programa: 'DSW', semestre: 1 },
});
await pedir('E08', 'POST', '/api/estudiantes', {
  cuerpo: { id_estudiante: 9, nombre: 'Repetido', cod_programa: 'DSW', semestre: 1 },
});
await pedir('E09', 'PUT', '/api/estudiantes/9', { cuerpo: { semestre: 2 } });
await pedir('E10', 'PUT', '/api/estudiantes/9', { cuerpo: { semestre: 1 } });
await pedir('E11', 'PUT', '/api/estudiantes/9', { cuerpo: { semestre: 11 } });
await pedir('E12', 'PUT', '/api/estudiantes/99', { cuerpo: { semestre: 3 } });
await pedir('E13', 'DELETE', '/api/estudiantes/1');
await pedir('E14', 'DELETE', '/api/estudiantes/9');

// 4 · Huella en auditoria: las tres operaciones exitosas sobre el estudiante 9
const huella = await pedir('E15', 'GET', '/api/auditoria?tabla=estudiantes&limite=3');
if (Array.isArray(huella)) {
  for (const f of huella.reverse()) {
    console.log(`      auditoria ${f.id_auditoria}: ${f.operacion} clave ${f.clave} · ${f.usuario}`);
  }
}
await pedir('E16', 'GET', '/api/inexistente');
