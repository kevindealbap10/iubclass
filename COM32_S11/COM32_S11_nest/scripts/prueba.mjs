// Recorrido de prueba del laboratorio · npm run prueba
// Uso: con el servidor en marcha (npm run start:dev), en otra terminal:
//   npm run prueba
// Cada línea muestra la petición, el código HTTP esperado, el obtenido y un
// resumen de la respuesta. Al final indica cuántas respuestas coincidieron y
// termina con código de salida 1 si alguna no coincidió.
// Se puede repetir: el paso P00 borra el estudiante 9 si quedó de una corrida
// anterior.
import { config } from 'dotenv';

config({ quiet: true });
const BASE = process.env.PRUEBA_BASE ?? `http://localhost:${process.env.PORT || 3000}`;
const DOCENTE = { correo: 'docente@lab.local', clave: 'Docente.2026' };
const ESTUDIANTE = { correo: 'estudiante@lab.local', clave: 'Estudiante.2026' };
let aciertos = 0;
let total = 0;

// token: texto del token, null para no enviar Authorization, o el encabezado completo.
async function pedir(etiqueta, esperado, metodo, ruta, { cuerpo, token = null, encabezado } = {}) {
  const encabezados = { 'Content-Type': 'application/json' };
  if (encabezado) encabezados.Authorization = encabezado;
  else if (token) encabezados.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: encabezados,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  let datos = texto;
  try { datos = JSON.parse(texto); } catch { /* 204 sin cuerpo */ }
  let resumen = Array.isArray(datos) ? `${datos.length} fila(s)` : (texto ? JSON.stringify(datos) : '(sin cuerpo)');
  if (resumen.length > 100) resumen = resumen.slice(0, 97) + '...';
  const coincide = [].concat(esperado).includes(r.status);
  if (etiqueta !== 'P00') { total++; if (coincide) aciertos++; }
  const marca = coincide ? 'OK   ' : 'FALLA';
  console.log(`${etiqueta} ${marca} ${metodo.padEnd(6)} ${ruta.padEnd(22)} esperado ${String(esperado).padEnd(7)} obtenido ${r.status}  ${resumen}`);
  return datos;
}

try {
  await fetch(BASE);
} catch {
  console.log(`No hay servidor en ${BASE}. Inícielo con npm run start:dev en otra terminal.`);
  process.exit(1);
}

// 0 · Preparación: deja la base sin el estudiante 9
const docente = await pedir('P00', [200], 'POST', '/auth/login', { cuerpo: DOCENTE });
await pedir('P00', [204, 404], 'DELETE', '/estudiantes/9', { token: docente.access_token });

// 1 · JwtAuthGuard: sin token, token mal formado, credenciales erradas
await pedir('E01', 401, 'GET', '/estudiantes');
await pedir('E02', 401, 'GET', '/estudiantes', { encabezado: 'Bearer abc' });
await pedir('E03', 401, 'POST', '/auth/login', { cuerpo: { ...ESTUDIANTE, clave: 'otra' } });

// 2 · Sesión del estudiante
const { access_token: tEst } = await pedir('E04', 200, 'POST', '/auth/login', { cuerpo: ESTUDIANTE });
const alterado = tEst.slice(0, -2) + (tEst.endsWith('AA') ? 'BB' : 'AA');
await pedir('E05', 401, 'GET', '/estudiantes', { token: alterado });
await pedir('E06', 200, 'GET', '/auth/perfil', { token: tEst });
await pedir('E07', 200, 'GET', '/estudiantes', { token: tEst });

// 3 · Escrituras: ValidationPipe (400), restricciones (409) y disparador BEFORE (422)
await pedir('E08', 201, 'POST', '/estudiantes', {
  token: tEst,
  cuerpo: { id_estudiante: 9, nombre: '  Estudiante   de   Prueba ', cod_programa: 'DSW', semestre: 1 },
});
await pedir('E09', 409, 'POST', '/estudiantes', {
  token: tEst,
  cuerpo: { id_estudiante: 9, nombre: 'Otro Nombre', cod_programa: 'DSW', semestre: 1 },
});
await pedir('E10', 422, 'POST', '/estudiantes', {
  token: tEst,
  cuerpo: { id_estudiante: 10, nombre: 'Ana', cod_programa: 'DSW', semestre: 1 },
});
await pedir('E11', 400, 'POST', '/estudiantes', {
  token: tEst,
  cuerpo: { id_estudiante: 10, nombre: 'Ana Pérez', cod_programa: 'DSW', semestre: 11 },
});
await pedir('E12', 200, 'PATCH', '/estudiantes/9', { token: tEst, cuerpo: { semestre: 2 } });
await pedir('E13', 422, 'PATCH', '/estudiantes/9', { token: tEst, cuerpo: { semestre: 1 } });
await pedir('E14', 404, 'PATCH', '/estudiantes/99', { token: tEst, cuerpo: { semestre: 3 } });

// 4 · RolesGuard: el estudiante no borra ni lee la auditoría
await pedir('E15', 403, 'DELETE', '/estudiantes/9', { token: tEst });
await pedir('E16', 403, 'GET', '/auditoria', { token: tEst });

// 5 · Sesión del docente
const { access_token: tDoc } = await pedir('E17', 200, 'POST', '/auth/login', { cuerpo: DOCENTE });
await pedir('E18', 409, 'DELETE', '/estudiantes/1', { token: tDoc });
await pedir('E19', 204, 'DELETE', '/estudiantes/9', { token: tDoc });

// 6 · Huella en auditoria: las tres operaciones exitosas sobre el estudiante 9
const huella = await pedir('E20', 200, 'GET', '/auditoria?limite=3', { token: tDoc });
if (Array.isArray(huella)) {
  for (const f of huella.reverse()) {
    console.log(`          auditoria ${f.id_auditoria}: ${f.operacion.padEnd(6)} clave ${f.clave} · ${f.usuario}`);
  }
}
await pedir('E21', 404, 'GET', '/inexistente', { token: tDoc });

console.log(`\n${aciertos} de ${total} respuestas con el código esperado.`);
process.exit(aciertos === total ? 0 : 1);
