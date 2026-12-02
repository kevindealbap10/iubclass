# COM30 · Sesión S11 · Laboratorio NestJS con PGlite

Programación en Base de Datos · Institución Universitaria de Barranquilla · 2026-III
Docente: Kevin Erney De Alba Pomárico · kerneydealba@unibarranquilla.edu.co

## Cambios respecto del contrato

El proyecto sigue el contrato común de la sesión (carpeta, archivos, rutas, códigos HTTP, guards,
decoradores y usuarios semilla). Diferencias y precisiones:

1. **Regla de INSERT en el disparador BEFORE.** El disparador del laboratorio Express solo rechazaba
   operaciones en UPDATE (semestre que baja). Para que `POST /estudiantes` pueda responder 422, como
   exige la tabla de rutas, `fn_validar_estudiante` agrega una regla que también se aplica al insertar:
   el nombre normalizado debe tener al menos dos palabras. Mensaje:
   `El nombre «Ana» debe incluir al menos un nombre y un apellido`.
2. **Pruebas e2e con `node:test`.** `test/app.e2e-spec.ts` usa supertest, como pide el contrato, con
   el ejecutor de pruebas que trae Node (`node --test`) en lugar de Jest. Son 25 pruebas y no añaden
   dependencias pesadas a la instalación en StackBlitz.
3. **Sin CLI de Nest.** `start:dev` es `node --watch -r ts-node/register src/main.ts` y `build` es
   `tsc`. El proyecto no depende de `@nestjs/cli`, ni global ni local.
4. **Arranque sin `.env`.** Si no existe `JWT_SECRETO`, el servidor usa un secreto de desarrollo fijo
   y lo advierte en la consola. Así `npm install && npm run start:dev` funciona sin configurar nada.
5. **Tablas adicionales.** Además de `estudiantes`, `auditoria` y `usuarios`, la base conserva
   `programas`, `asignaturas` y `matriculas` del laboratorio Express. Las claves foráneas producen los
   casos 409 por SQLSTATE 23503 (programa inexistente, estudiante con matrículas).
6. **Cuerpo de los errores.** El contrato no lo fijaba. Todas las respuestas de error tienen la forma
   `{ "estado": 422, "mensaje": "...", "codigo": "P0001", "detalle": "..." }`; `codigo` y `detalle`
   solo aparecen en errores de PostgreSQL. En los errores del ValidationPipe, `mensaje` es una lista.
7. **Versiones.** NestJS 11.2.12 (la última de la versión 11) y TypeScript 5.9.3. TypeScript 7 no se
   usa porque es un compilador nativo.

## Qué es

Este proyecto es una API **NestJS** (TypeScript) con autenticación por token JWT, control de acceso por
rol y un CRUD de `estudiantes` sobre **PGlite**, que es PostgreSQL compilado a WebAssembly. PGlite corre
dentro del mismo proceso de Node: no hay servidor de base de datos aparte, no hay puerto TCP y no hay
nada que instalar. Por eso el proyecto funciona igual en StackBlitz y en la terminal del equipo.

La base tiene los mismos disparadores del laboratorio Express con Supabase: uno BEFORE por fila que
normaliza y valida, y uno AFTER por fila que deja en `auditoria` una huella de cada INSERT, UPDATE y
DELETE con el correo del usuario autenticado, la operación y la fila antes y después en JSON.

## Requisitos

- **StackBlitz**: un navegador basado en Chromium (Chrome o Edge) y una cuenta de GitHub para guardar el
  proyecto con Fork.
- **Terminal local**: Node.js 20 o posterior con npm. En la sala, Node está en `C:\Program Files\nodejs`
  aunque no figure en el PATH.

## Contenido

| Ruta | Qué es |
|---|---|
| `src/main.ts` | Punto de entrada: ValidationPipe global, filtro global, archivos de `public/` |
| `src/app.module.ts` | Módulo raíz: importa los módulos y aplica el middleware de registro |
| `src/comun/registro.middleware.ts` | Middleware: una línea en consola por petición |
| `src/comun/pg-excepcion.filter.ts` | Filtro: errores de Nest y de PostgreSQL a estado HTTP |
| `src/comun/publico.decorator.ts` | `@Publico()`: ruta sin token |
| `src/comun/roles.decorator.ts` | `@Roles('docente')`: roles que pueden usar la ruta |
| `src/db/db.module.ts`, `db.service.ts` | Base PGlite: `consulta()` y `comoUsuario()` |
| `src/auth/auth.controller.ts`, `auth.service.ts` | Login, registro y perfil |
| `src/auth/jwt-auth.guard.ts` | Guard global: 401 si el token falta, está alterado o vencido |
| `src/auth/roles.guard.ts` | Guard global: 403 si el rol no alcanza |
| `src/auth/dto/` | DTO de login y registro (class-validator) |
| `src/estudiantes/` | Controlador, servicio y DTO del CRUD |
| `src/auditoria/` | Controlador y servicio de lectura de `auditoria` |
| `sql/01_esquema.sql` a `04_semilla.sql` | Tablas, disparadores, usuarios y datos de prueba |
| `public/index.html` | Consola de pruebas en el navegador (ruta `/`) |
| `scripts/prueba.mjs` | Recorrido automático con códigos esperados |
| `scripts/reiniciar-db.mjs` | Borra y recrea la base |
| `test/app.e2e-spec.ts` | Pruebas de extremo a extremo |

## Scripts

| Orden | Qué hace |
|---|---|
| `npm run start:dev` | Ejecuta el TypeScript directamente y reinicia al guardar un archivo |
| `npm run build` | Compila `src/` a `dist/` con `tsc` |
| `npm start` | Ejecuta el código compilado (`dist/main.js`); requiere `npm run build` antes |
| `npm run test:e2e` | 25 pruebas con la base en memoria; no necesita el servidor en marcha |
| `npm run prueba` | Recorrido de 21 peticiones contra el servidor en marcha |
| `npm run db:reiniciar` | Borra `datos/pglite` y la crea de nuevo; detenga el servidor antes |

## Paso a paso en StackBlitz

1. Abra <https://stackblitz.com> e inicie sesión con GitHub.
2. Cree un proyecto **Node.js** en blanco (**New project** > **Node.js**, o la dirección
   <https://node.new>). Borre los archivos de ejemplo que trae.
3. Descomprima `COM30_S11_nest.zip` en su equipo y arrastre el **contenido** de la carpeta
   `COM30_S11_nest` (no la carpeta misma) al explorador de archivos de StackBlitz. Debe quedar
   `package.json` en la raíz del proyecto.
4. En la terminal de StackBlitz:

   ```
   npm install
   npm run start:dev
   ```

   La primera vez PGlite crea la base y tarda unos segundos. El arranque termina con:

   ```
   [DbService] Base PGlite creada en ./datos/pglite con 01_esquema.sql, 02_disparadores.sql, ...
   [main] Servidor COM30 S11 (NestJS) escuchando en http://localhost:3000
   ```

5. La vista previa abre la consola de pruebas. Si no se abre, use el ícono de vista previa del puerto
   3000.
6. Para el recorrido automático, abra una segunda terminal (botón **+**) y ejecute `npm run prueba`.
7. Guarde el proyecto con **Fork**: el enlace del fork es el que se entrega.

## Paso a paso en la terminal local

En PowerShell, dentro de la carpeta del proyecto:

```
$env:Path = "C:\Program Files\nodejs;" + $env:Path
npm install
npm run start:dev
```

Abra <http://localhost:3000>. Para otro puerto: `$env:PORT = "3300"; npm run start:dev`, y en la segunda
terminal `$env:PORT = "3300"; npm run prueba`. Para la versión compilada: `npm run build` y `npm start`.

## Usuarios de prueba

| Correo | Clave | Rol | Puede |
|---|---|---|---|
| `docente@lab.local` | `Docente.2026` | docente | todo, incluidos DELETE y la auditoría |
| `estudiante@lab.local` | `Estudiante.2026` | estudiante | listar, ver, crear y editar estudiantes |

`POST /auth/registro` crea usuarios nuevos, siempre con rol estudiante. Las claves se guardan como hash
bcrypt (`sql/03_usuarios.sql`).

## Rutas

| Método y ruta | Acceso | Respuestas |
|---|---|---|
| `POST /auth/login` `{correo, clave}` | `@Publico` | 200 `{access_token, usuario:{correo, rol}}` · 400 · 401 |
| `POST /auth/registro` `{correo, clave}` | `@Publico` | 201 `{correo, rol}` · 400 · 409 correo repetido |
| `GET /auth/perfil` | token | 200 `{correo, rol}` · 401 |
| `GET /estudiantes` | token | 200 lista |
| `GET /estudiantes/:id` | token | 200 · 400 id no numérico · 404 |
| `POST /estudiantes` | token | 201 · 400 DTO · 409 duplicado o programa inexistente · 422 disparador |
| `PATCH /estudiantes/:id` | token | 200 · 400 · 404 · 422 disparador |
| `DELETE /estudiantes/:id` | token + `@Roles('docente')` | 204 · 403 rol estudiante · 404 · 409 con matrículas |
| `GET /auditoria?limite=50` | token + `@Roles('docente')` | 200 filas con usuario, operación, `datos_antes` y `datos_despues` |

El token se envía en el encabezado `Authorization: Bearer <token>`, vence a los 30 minutos
(`JWT_MINUTOS`) y va firmado con HS256 y `JWT_SECRETO` (ver `.env.example`).

## Ciclo de una petición

```
navegador o script
   │  POST /estudiantes   Authorization: Bearer <token>   { ...cuerpo JSON... }
   ▼
1. RegistroMiddleware      anota la hora; al terminar escribe método, ruta, estado y ms
2. JwtAuthGuard            ¿@Publico? pasa. Si no: verifica firma y vencimiento   → 401
3. RolesGuard              ¿@Roles en la ruta? compara con el rol del token        → 403
4. Pipes                   ValidationPipe con el DTO; ParseIntPipe con :id         → 400
5. Controlador             traduce HTTP a una llamada del servicio
6. Servicio                arma el SQL con parámetros $1, $2 ...
7. DbService.comoUsuario   BEGIN; set_config('app.usuario', correo, true)
8. PGlite (PostgreSQL)     BEFORE (normaliza, valida) → fila → AFTER (auditoria)  → P0001, 23505 ...
   ◄── respuesta 201 con la fila, o el error pasa por:
9. PgExcepcionFilter       HttpException → su estado; P0001 → 422; 23505 y 23503 → 409; 23514 → 400
```

Si el disparador BEFORE rechaza la fila, la transacción se revierte completa: no queda fila en
`estudiantes` ni en `auditoria`.

**Cómo llega el usuario a la auditoría.** `DbService.comoUsuario(correo, ...)` abre una transacción y
ejecuta `SELECT set_config('app.usuario', $1, true)` antes de la sentencia. El disparador AFTER lee el
valor con `current_setting('app.usuario', true)`. Es el equivalente local de `auth.jwt() ->> 'email'` en
Supabase. Las 8 filas de la semilla aparecen con el usuario `carga inicial (04_semilla.sql)` porque ese
archivo usa el mismo mecanismo.

## Resultado esperado de `npm run prueba`

Salida real obtenida con la base recién creada (las respuestas largas se recortan):

```
P00 OK    POST   /auth/login            esperado 200     obtenido 200  {"access_token":"eyJ...
P00 OK    DELETE /estudiantes/9         esperado 204,404 obtenido 404  {"estado":404,"mensaje":"No existe el estudiante 9"}
E01 OK    GET    /estudiantes           esperado 401     obtenido 401  {"estado":401,"mensaje":"Falta el encabezado Authorization: Bearer <token>"}
E02 OK    GET    /estudiantes           esperado 401     obtenido 401  {"estado":401,"mensaje":"Token mal formado"}
E03 OK    POST   /auth/login            esperado 401     obtenido 401  {"estado":401,"mensaje":"Correo o clave incorrectos"}
E04 OK    POST   /auth/login            esperado 200     obtenido 200  {"access_token":"eyJ...
E05 OK    GET    /estudiantes           esperado 401     obtenido 401  {"estado":401,"mensaje":"Token inválido: la firma no coincide"}
E06 OK    GET    /auth/perfil           esperado 200     obtenido 200  {"correo":"estudiante@lab.local","rol":"estudiante"}
E07 OK    GET    /estudiantes           esperado 200     obtenido 200  8 fila(s)
E08 OK    POST   /estudiantes           esperado 201     obtenido 201  {"id_estudiante":9,"nombre":"Estudiante de Prueba",...
E09 OK    POST   /estudiantes           esperado 409     obtenido 409  {"estado":409,"mensaje":"duplicate key value violates unique constraint \"estudiantes_pkey\"",...
E10 OK    POST   /estudiantes           esperado 422     obtenido 422  {"estado":422,"mensaje":"El nombre «Ana» debe incluir al menos un nombre y un apellido",...
E11 OK    POST   /estudiantes           esperado 400     obtenido 400  {"estado":400,"mensaje":["semestre debe estar entre 1 y 10"]}
E12 OK    PATCH  /estudiantes/9         esperado 200     obtenido 200  {"id_estudiante":9,...,"semestre":2,...
E13 OK    PATCH  /estudiantes/9         esperado 422     obtenido 422  {"estado":422,"mensaje":"El semestre del estudiante 9 no puede bajar de 2 a 1","codigo":"P0001"}
E14 OK    PATCH  /estudiantes/99        esperado 404     obtenido 404  {"estado":404,"mensaje":"No existe el estudiante 99"}
E15 OK    DELETE /estudiantes/9         esperado 403     obtenido 403  {"estado":403,"mensaje":"Esta ruta exige el rol docente; su rol es estudiante"}
E16 OK    GET    /auditoria             esperado 403     obtenido 403  {"estado":403,"mensaje":"Esta ruta exige el rol docente; su rol es estudiante"}
E17 OK    POST   /auth/login            esperado 200     obtenido 200  {"access_token":"eyJ...
E18 OK    DELETE /estudiantes/1         esperado 409     obtenido 409  {"estado":409,"mensaje":"update or delete on table \"estudiantes\" violates foreign key constrain...
E19 OK    DELETE /estudiantes/9         esperado 204     obtenido 204  (sin cuerpo)
E20 OK    GET    /auditoria?limite=3    esperado 200     obtenido 200  3 fila(s)
          auditoria 9: INSERT clave 9 · estudiante@lab.local
          auditoria 10: UPDATE clave 9 · estudiante@lab.local
          auditoria 11: DELETE clave 9 · docente@lab.local

21 de 21 respuestas con el código esperado.
```

E09, E10, E11 y E13 no dejan fila en `auditoria`: E11 no llega a la base (lo detiene el pipe) y en los
demás el error revierte la transacción. Los números de auditoría aumentan en cada corrida porque la base
se conserva en disco.

## Persistencia y reinicio de la base

Con el valor por defecto de `DB_DIR`, la base queda en `datos/pglite` y se conserva al detener y volver
a iniciar el servidor (se comprobó deteniendo el proceso a la fuerza). En StackBlitz la carpeta vive en
el proyecto del navegador: un Fork no siempre la incluye, y en ese caso el servidor la crea de nuevo.

`npm run db:reiniciar` borra la carpeta y ejecuta `sql/01` a `sql/04`. Detenga antes el servidor
(Ctrl+C): PGlite no bloquea la carpeta, y dos procesos que la abren a la vez pueden dañarla sin mostrar
ningún error.

## Errores frecuentes

| Mensaje real | Por qué ocurre | Corrección |
|---|---|---|
| `Error: listen EADDRINUSE: address already in use :::3000` | Otro proceso usa el puerto: otra terminal con el servidor, u otro proyecto | Detenga el otro servidor con Ctrl+C, o use otro puerto (`PORT`) |
| `Error: Cannot find module 'ts-node/register'` | Se ejecutó `npm run start:dev` sin `npm install` | Ejecute `npm install` en la carpeta que contiene `package.json` |
| `npm error enoent Could not read package.json` | Se arrastró la carpeta completa y `package.json` quedó un nivel abajo | Arrastre el contenido de la carpeta, o ejecute `cd COM30_S11_nest` |
| 401 `Falta el encabezado Authorization: Bearer <token>` | No se inició sesión, o se quitó el token | `POST /auth/login` y enviar el token en `Authorization` |
| 401 `Token vencido: inicie sesión de nuevo` | Pasaron más de 30 minutos desde el inicio de sesión | Iniciar sesión otra vez |
| 401 `Token inválido: la firma no coincide` | El token se alteró, o el servidor se reinició con otro `JWT_SECRETO` | Iniciar sesión otra vez |
| 403 `Esta ruta exige el rol docente; su rol es estudiante` | DELETE o auditoría con el usuario estudiante | Iniciar sesión como `docente@lab.local` |
| 400 `["property edad should not exist"]` | El cuerpo trae un campo que el DTO no declara (`forbidNonWhitelisted`) | Enviar solo los campos del DTO |
| 400 `["id_estudiante debe ser mayor que 0","id_estudiante debe ser un número entero"]` | El número viajó como texto (`"9"`): el pipe no convierte tipos del cuerpo | Enviar `9` sin comillas |
| 400 `Validation failed (numeric string is expected)` | `ParseIntPipe` recibió un `:id` que no es entero (`/estudiantes/abc`) | Usar un id numérico en la ruta |
| 400 `Expected property name or '}' in JSON at position 1 (line 1 column 2)` | El cuerpo no es JSON válido | Revisar comillas dobles y comas del JSON |
| 422 `El semestre del estudiante 9 no puede bajar de 2 a 1` | Regla del disparador BEFORE en UPDATE | Es el comportamiento esperado: la base rechaza el cambio |
| 409 `update or delete on table "estudiantes" violates foreign key constraint ...` | El estudiante tiene matrículas (SQLSTATE 23503) | Borrar un estudiante sin matrículas (4, 6 o uno creado) |

## Equivalencias con el laboratorio Express

| Laboratorio Express (`COM30_S11_laboratorio`) | Este laboratorio NestJS |
|---|---|
| `app.use(registrarPeticiones)` | `RegistroMiddleware` aplicado en `AppModule.configure()` |
| `router.use(autenticar)` en cada archivo de rutas | `JwtAuthGuard` global con `APP_GUARD`; excepciones con `@Publico()` |
| Sin control por rol | `RolesGuard` global y `@Roles('docente')` en la ruta |
| `tomar(req.body, CAMPOS)` y `if (faltan.length)` | DTO con class-validator y `ValidationPipe` global |
| `leerId(req)` | `ParseIntPipe` en `@Param('id', ParseIntPipe)` |
| `manejarErrores(err, req, res, next)` | `PgExcepcionFilter` con `@Catch()` |
| `ESTADO_POR_CODIGO` en `errores.js` | La misma tabla en `pg-excepcion.filter.ts` |
| `router.get('/', async (req, res) => ...)` | `@Get()` en un método de `EstudiantesController` |
| `res.status(201).json(data)` | `return fila` (Nest responde 201 a todo POST) |
| `res.status(204).end()` | `@HttpCode(204)` |
| `req.usuario` que deja `autenticar` | `req.usuario` que deja `JwtAuthGuard` |
| Supabase (PostgreSQL remoto, API por HTTPS) | PGlite (PostgreSQL en WebAssembly, en el mismo proceso) |
| Supabase Auth firma y valida el token | `@nestjs/jwt` firma y valida con `JWT_SECRETO` |
| `auth.jwt() ->> 'email'` en el disparador | `current_setting('app.usuario', true)` declarado por `DbService.comoUsuario()` |
| Políticas RLS y GRANT (`postgres_03_seguridad.sql`) | Guards en el servidor; la base tiene un solo usuario |
| `PUT /api/estudiantes/:id` | `PATCH /estudiantes/:id` (actualización parcial) |


## Ver la base con un cliente gráfico (DBeaver)

Al arrancar, el backend abre también el protocolo de PostgreSQL sobre la misma base PGlite
(paquete `@electric-sql/pglite-socket`). La consola muestra la línea
«PostgreSQL para DBeaver en 127.0.0.1:5433».

En DBeaver: Nueva conexión › PostgreSQL › host `127.0.0.1`, puerto `5433`, base `postgres`,
usuario `postgres`, sin contraseña; en la pestaña SSL, desactivado. Las tablas están en el esquema
`public`: `estudiantes`, `auditoria`, `usuarios`, `programas`, `asignaturas`, `matriculas`.
Cada cambio hecho desde Angular aparece en `auditoria` con el correo de quien lo hizo.

`PG_PUERTO=0` desactiva este puerto; `PG_PUERTO=5440` lo cambia. Mientras DBeaver está conectado,
la API sigue funcionando: PGlite atiende las consultas de ambos en orden.


## Configuración (.env) · equivalente a application.yml de Spring

| Spring | Este proyecto |
|---|---|
| `application.properties` / `application.yml` | `.env` (y, opcional, `config/aplicacion.yml`) |
| `@ConfigurationProperties` | `src/config/configuracion.ts` (propiedades agrupadas y tipadas) |
| `@Value("${jwt.secreto}")`, `Environment` | `ConfigService.get('jwt.secreto')`, inyectado por constructor |
| La variable de entorno pisa a `application.yml` | Igual: entorno > `.env` > `config/aplicacion.yml` > valor por defecto |

Primera vez: copie `.env.example` como `.env` y cambie `JWT_SECRETO`. El `.env` no se sube al
repositorio. Propiedades: `PORT` (3001), `DB_DIR` (`./datos/pglite`), `PG_PUERTO` (5433),
`JWT_SECRETO`, `JWT_MINUTOS` (30). Para usar YAML, copie `config/aplicacion.example.yml` como
`config/aplicacion.yml`. `ConfigModule.forRoot()` en `app.module.ts` carga todo al arrancar.
