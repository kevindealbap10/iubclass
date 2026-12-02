// Pruebas de extremo a extremo (e2e) · npm run test:e2e
// Levantan la aplicación completa en memoria (DB_DIR=memoria) con la misma
// configuración de main.ts y le envían peticiones HTTP reales con supertest,
// sin abrir un puerto. Cada petición recorre el ciclo completo:
// middleware -> guards -> pipes -> controlador -> servicio -> PGlite -> filtro.
// Usan el ejecutor de pruebas que trae Node (node:test); las pruebas corren en
// orden y comparten la misma base, de modo que cada una parte del estado que
// dejó la anterior.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurar } from '../src/main';

process.env.DB_DIR = 'memoria';
process.env.JWT_SECRETO = 'secreto-de-las-pruebas-e2e';

let app: NestExpressApplication;
let http: App;
let tokenDocente = '';
let tokenEstudiante = '';

// Última fila de auditoria, leída por la API con el token del docente.
async function ultimaAuditoria() {
  const r = await request(http).get('/auditoria?limite=1').set('Authorization', `Bearer ${tokenDocente}`);
  assert.equal(r.status, 200);
  return r.body[0];
}

before(async () => {
  const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = configurar(modulo.createNestApplication<NestExpressApplication>({ logger: false }));
  await app.init();
  http = app.getHttpServer();
});

after(async () => {
  await app.close();
});

describe('Autenticación', () => {
  test('login correcto del docente: 200 con token y rol', async () => {
    const r = await request(http).post('/auth/login').send({ correo: 'docente@lab.local', clave: 'Docente.2026' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.usuario, { correo: 'docente@lab.local', rol: 'docente' });
    assert.equal(r.body.access_token.split('.').length, 3);
    tokenDocente = r.body.access_token;
  });

  test('login correcto del estudiante: 200', async () => {
    const r = await request(http).post('/auth/login').send({ correo: 'estudiante@lab.local', clave: 'Estudiante.2026' });
    assert.equal(r.status, 200);
    assert.equal(r.body.usuario.rol, 'estudiante');
    tokenEstudiante = r.body.access_token;
  });

  test('login con clave incorrecta: 401', async () => {
    const r = await request(http).post('/auth/login').send({ correo: 'docente@lab.local', clave: 'otra' });
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Correo o clave incorrectos');
  });

  test('registro: 201 con rol estudiante, 409 si se repite, 400 con una clave de 5 caracteres', async () => {
    const nuevo = { correo: 'nuevo@lab.local', clave: 'Clave.2026' };
    const r1 = await request(http).post('/auth/registro').send(nuevo);
    assert.equal(r1.status, 201);
    assert.deepEqual(r1.body, { correo: 'nuevo@lab.local', rol: 'estudiante' });
    const r2 = await request(http).post('/auth/registro').send(nuevo);
    assert.equal(r2.status, 409);
    assert.equal(r2.body.codigo, '23505');
    const r3 = await request(http).post('/auth/registro').send({ correo: 'otro@lab.local', clave: 'corta' });
    assert.equal(r3.status, 400);
  });

  test('perfil con token: 200', async () => {
    const r = await request(http).get('/auth/perfil').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { correo: 'estudiante@lab.local', rol: 'estudiante' });
  });
});

describe('JwtAuthGuard: 401', () => {
  test('sin token', async () => {
    const r = await request(http).get('/estudiantes');
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Falta el encabezado Authorization: Bearer <token>');
  });

  test('token mal formado', async () => {
    const r = await request(http).get('/estudiantes').set('Authorization', 'Bearer abc');
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Token mal formado');
  });

  test('token con la firma alterada', async () => {
    const alterado = tokenDocente.slice(0, -2) + (tokenDocente.endsWith('AA') ? 'BB' : 'AA');
    const r = await request(http).get('/estudiantes').set('Authorization', `Bearer ${alterado}`);
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Token inválido: la firma no coincide');
  });

  test('token vencido', async () => {
    const vencido = app.get(JwtService).sign(
      { sub: 1, correo: 'docente@lab.local', rol: 'docente' },
      { expiresIn: -10 },
    );
    const r = await request(http).get('/estudiantes').set('Authorization', `Bearer ${vencido}`);
    assert.equal(r.status, 401);
    assert.equal(r.body.mensaje, 'Token vencido: inicie sesión de nuevo');
  });
});

describe('RolesGuard: 403 para el rol estudiante', () => {
  test('DELETE /estudiantes/:id', async () => {
    const r = await request(http).delete('/estudiantes/6').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r.status, 403);
  });

  test('GET /auditoria', async () => {
    const r = await request(http).get('/auditoria').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r.status, 403);
  });
});

describe('CRUD de estudiantes y auditoría', () => {
  test('GET lista: 200 con los 8 estudiantes semilla', async () => {
    const r = await request(http).get('/estudiantes').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 8);
  });

  test('GET por id: 200 y 404', async () => {
    const r1 = await request(http).get('/estudiantes/3').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r1.status, 200);
    assert.equal(r1.body.nombre, 'Camila Orozco Barros');
    const r2 = await request(http).get('/estudiantes/99').set('Authorization', `Bearer ${tokenEstudiante}`);
    assert.equal(r2.status, 404);
  });

  test('POST: 201, el disparador BEFORE normaliza el nombre y el AFTER audita con el correo', async () => {
    const r = await request(http)
      .post('/estudiantes')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ id_estudiante: 9, nombre: '  Estudiante   de   Prueba ', cod_programa: 'DSW', semestre: 1 });
    assert.equal(r.status, 201);
    assert.deepEqual(r.body, { id_estudiante: 9, nombre: 'Estudiante de Prueba', cod_programa: 'DSW', semestre: 1, estado: 'ACTIVO' });
    const a = await ultimaAuditoria();
    assert.equal(a.operacion, 'INSERT');
    assert.equal(a.clave, '9');
    assert.equal(a.usuario, 'estudiante@lab.local');
    assert.equal(a.datos_antes, null);
    assert.equal(a.datos_despues.nombre, 'Estudiante de Prueba');
  });

  test('POST con DTO inválido: 400 (semestre 11 y campo no declarado)', async () => {
    const r = await request(http)
      .post('/estudiantes')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ id_estudiante: 10, nombre: 'Ana Pérez', cod_programa: 'DSW', semestre: 11, edad: 20 });
    assert.equal(r.status, 400);
    assert.ok(r.body.mensaje.includes('semestre debe estar entre 1 y 10'));
    assert.ok(r.body.mensaje.includes('property edad should not exist'));
  });

  test('POST duplicado: 409 (23505) y sin fila nueva en auditoria', async () => {
    const antes = await ultimaAuditoria();
    const r = await request(http)
      .post('/estudiantes')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ id_estudiante: 9, nombre: 'Otro Nombre', cod_programa: 'DSW', semestre: 1 });
    assert.equal(r.status, 409);
    assert.equal(r.body.codigo, '23505');
    assert.equal((await ultimaAuditoria()).id_auditoria, antes.id_auditoria);
  });

  test('POST con programa inexistente: 409 (23503)', async () => {
    const r = await request(http)
      .post('/estudiantes')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ id_estudiante: 10, nombre: 'Ana Pérez', cod_programa: 'XYZ', semestre: 1 });
    assert.equal(r.status, 409);
    assert.equal(r.body.codigo, '23503');
  });

  test('POST con una sola palabra en el nombre: 422 del disparador BEFORE', async () => {
    const r = await request(http)
      .post('/estudiantes')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ id_estudiante: 10, nombre: '  Ana  ', cod_programa: 'DSW', semestre: 1 });
    assert.equal(r.status, 422);
    assert.equal(r.body.codigo, 'P0001');
    assert.equal(r.body.mensaje, 'El nombre «Ana» debe incluir al menos un nombre y un apellido');
  });

  test('PATCH: 200 y auditoria UPDATE con OLD y NEW', async () => {
    const r = await request(http)
      .patch('/estudiantes/9')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ semestre: 2 });
    assert.equal(r.status, 200);
    assert.equal(r.body.semestre, 2);
    const a = await ultimaAuditoria();
    assert.equal(a.operacion, 'UPDATE');
    assert.equal(a.usuario, 'estudiante@lab.local');
    assert.equal(a.datos_antes.semestre, 1);
    assert.equal(a.datos_despues.semestre, 2);
  });

  test('PATCH que baja el semestre: 422 del disparador BEFORE', async () => {
    const r = await request(http)
      .patch('/estudiantes/9')
      .set('Authorization', `Bearer ${tokenEstudiante}`)
      .send({ semestre: 1 });
    assert.equal(r.status, 422);
    assert.equal(r.body.mensaje, 'El semestre del estudiante 9 no puede bajar de 2 a 1');
  });

  test('PATCH de un id inexistente: 404; sin campos: 400', async () => {
    const r1 = await request(http).patch('/estudiantes/99').set('Authorization', `Bearer ${tokenEstudiante}`).send({ semestre: 3 });
    assert.equal(r1.status, 404);
    const r2 = await request(http).patch('/estudiantes/9').set('Authorization', `Bearer ${tokenEstudiante}`).send({});
    assert.equal(r2.status, 400);
  });

  test('DELETE de un estudiante con matrículas: 409 (23503)', async () => {
    const r = await request(http).delete('/estudiantes/1').set('Authorization', `Bearer ${tokenDocente}`);
    assert.equal(r.status, 409);
    assert.equal(r.body.codigo, '23503');
  });

  test('DELETE del docente: 204 y auditoria DELETE con su correo', async () => {
    const r = await request(http).delete('/estudiantes/9').set('Authorization', `Bearer ${tokenDocente}`);
    assert.equal(r.status, 204);
    assert.equal(r.text, '');
    const a = await ultimaAuditoria();
    assert.equal(a.operacion, 'DELETE');
    assert.equal(a.clave, '9');
    assert.equal(a.usuario, 'docente@lab.local');
    assert.equal(a.datos_despues, null);
  });

  test('DELETE de un id inexistente: 404', async () => {
    const r = await request(http).delete('/estudiantes/9').set('Authorization', `Bearer ${tokenDocente}`);
    assert.equal(r.status, 404);
  });

  test('auditoria completa: 8 de la semilla + INSERT, UPDATE y DELETE del estudiante 9', async () => {
    const r = await request(http).get('/auditoria').set('Authorization', `Bearer ${tokenDocente}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 11);
    const recorrido = r.body.slice(0, 3).reverse().map((f: { operacion: string; usuario: string }) => `${f.operacion} ${f.usuario}`);
    assert.deepEqual(recorrido, ['INSERT estudiante@lab.local', 'UPDATE estudiante@lab.local', 'DELETE docente@lab.local']);
  });
});
