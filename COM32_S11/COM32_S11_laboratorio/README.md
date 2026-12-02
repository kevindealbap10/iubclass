# COM32 · Sesión S11 · Laboratorio de CRUD con autenticación

Programación en Base de Datos · Institución Universitaria de Barranquilla · 2026-III
Docente: Kevin Erney De Alba Pomárico · kerneydealba@unibarranquilla.edu.co

Este proyecto es un servidor **Express** con tres middleware (registro de peticiones, autenticación con
token y manejo de errores) y un CRUD de `estudiantes` sobre **Supabase** (PostgreSQL). La base de datos
tiene disparadores: uno BEFORE que valida y corrige cada fila, y uno AFTER que deja en la tabla `auditoria`
una huella de cada INSERT, UPDATE y DELETE con el correo del usuario autenticado.

Todo se hace en el navegador: Supabase para la base de datos y StackBlitz para el servidor. No se instala
nada en el equipo.

## Contenido

| Ruta | Qué es |
|---|---|
| `src/servidor.js` | Aplicación Express: orden de los middleware y de las rutas |
| `src/config.js` | Carga el archivo `.env` |
| `src/supabase.js` | Clientes de Supabase: anónimo y en nombre del usuario |
| `src/middleware/registro.js` | Middleware 1 · una línea en consola por petición |
| `src/middleware/autenticar.js` | Middleware 2 · valida el token y responde 401 |
| `src/middleware/errores.js` | Middleware 3 · convierte errores de PostgreSQL en estados HTTP |
| `src/rutas/auth.js` | `POST /auth/registro`, `POST /auth/login`, `GET /auth/yo` |
| `src/rutas/estudiantes.js` | CRUD completo de estudiantes (ejemplo de clase) |
| `src/rutas/auditoria.js` | `GET /api/auditoria` (solo lectura) |
| `src/rutas/matriculas.js` | Andamio del Taller 11 (sin resolver) |
| `public/index.html` | Consola de pruebas en el navegador |
| `scripts/prueba.mjs` | Recorrido automático del ejemplo de clase |
| `sql/postgres_01` a `postgres_04` | Esquema, disparadores, permisos y verificación en Supabase |
| `sql/oracle_01_disparadores.sql` | Los mismos disparadores en Oracle APEX |
| `sql/equivalencias_plsql_plpgsql.txt` | Tabla de equivalencias PL/SQL ↔ PL/pgSQL |

## Recorrido de una petición

```
navegador o script
   │  GET /api/estudiantes   Authorization: Bearer <token>
   ▼
Express ── express.json ── registrarPeticiones ── autenticar ── ruta CRUD ──┐
                                   │ 401 si el token falta,               │ supabase-js con el
                                   │ está mal formado, vencido o es       │ token del usuario
                                   │ inválido                             ▼
                                                       API de Supabase (PostgREST, HTTPS)
                                                                          │ rol authenticated
                                                                          ▼
                                    PostgreSQL: GRANT + RLS ── BEFORE (valida) ── fila ── AFTER (auditoria)
   ◄── manejarErrores: P0001 → 422, 23505 → 409, 23514 → 400, 42501 → 403 ...
```

El servidor no abre una conexión TCP a PostgreSQL: cada consulta viaja por HTTPS a la API de Supabase. Por
eso funciona en StackBlitz, que no permite conexiones TCP directas.

## Paso 1 · Proyecto de Supabase y esquema

1. Ingrese a <https://supabase.com>, opción **Start your project**, con su cuenta de GitHub o su correo.
   Cree un proyecto (**New project**), región **East US**. Anote la contraseña de la base.
2. Menú izquierdo, **SQL Editor** > **New query**. Pegue y ejecute (**Run**), en este orden:
   - `sql/postgres_01_esquema.sql` · la última consulta debe mostrar `3 · 8 · 4 · 16`.
   - `sql/postgres_02_disparadores.sql` · la última consulta lista cinco filas.
   - `sql/postgres_03_seguridad.sql` · cinco tablas con `rowsecurity = true`.
3. En `sql/postgres_04_verificacion.sql`, seleccione cada consulta V1 a V6 y ejecútela por separado.
   V4 debe fallar con `El semestre del estudiante 3 no puede bajar de 2 a 1`.

## Paso 2 · Usuario de prueba

**Authentication** > **Users** > **Add user** > **Create new user**. Escriba su correo institucional y una
contraseña, y marque **Auto Confirm User**. Sin esa marca, el inicio de sesión responde
`Credenciales inválidas` hasta que se confirme el correo.

## Paso 3 · URL y clave pública

Botón **Connect** del proyecto, o **Project Settings** > **API Keys**. Copie:

- **Project URL**: `https://<referencia>.supabase.co`
- **Publishable key** (`sb_publishable_...`). Si el proyecto muestra la pestaña **Legacy API keys**, la
  clave `anon` funciona igual.

No use la clave secreta (`sb_secret_...` o `service_role`): salta las políticas RLS y no debe estar en el
código de una aplicación.

## Paso 4 · Proyecto en StackBlitz

1. Abra el proyecto en StackBlitz con el enlace que se publica en el aula. Si recibió la carpeta
   comprimida, abra <https://stackblitz.com>, cree un proyecto **Node.js** en blanco y arrastre el contenido
   de esta carpeta al explorador de archivos.
2. Copie `.env.example` con el nombre `.env` y escriba `SUPABASE_URL`, `SUPABASE_KEY`, `PRUEBA_EMAIL` y
   `PRUEBA_PASSWORD`.
3. En la terminal: `npm install` y después `npm start`. Debe aparecer
   `Servidor COM32 S11 escuchando en el puerto 3000`.
4. La vista previa abre la consola de pruebas (`public/index.html`). Inicie sesión y envíe peticiones.
5. Para el recorrido automático, abra una segunda terminal (botón **+**) y ejecute `npm run prueba`.

Guarde el proyecto con **Fork** para que quede en su cuenta: el enlace del fork es el que se entrega.

## Paso 5 · Resultado esperado de `npm run prueba`

```
E01 GET    /api/estudiantes        -> 401 {"error":"Falta el encabezado Authorization: Bearer <token>"}
E02 GET    /api/estudiantes        -> 401 {"error":"Token mal formado"}
E03 POST   /auth/login             -> 200 {"access_token":"eyJ...", ...}
E04 GET    /api/estudiantes        -> 401 {"error":"Token inválido"}
E05 GET    /auth/yo                -> 200 {"id":"...","email":"<su correo>"}
E06 GET    /api/estudiantes?programa=DSW -> 200 4 fila(s)
E07 POST   /api/estudiantes        -> 201 {"id_estudiante":9,"nombre":"Estudiante de Prueba",...}
E08 POST   /api/estudiantes        -> 409 duplicate key value violates unique constraint ... (23505)
E09 PUT    /api/estudiantes/9      -> 200 {..."semestre":2...}
E10 PUT    /api/estudiantes/9      -> 422 El semestre del estudiante 9 no puede bajar de 2 a 1 (P0001)
E11 PUT    /api/estudiantes/9      -> 400 ... violates check constraint "estudiantes_semestre_check" (23514)
E12 PUT    /api/estudiantes/99     -> 404 No existe el estudiante 99
E13 DELETE /api/estudiantes/1      -> 409 ... violates foreign key constraint ... (23503)
E14 DELETE /api/estudiantes/9      -> 204
E15 GET    /api/auditoria?tabla=estudiantes&limite=3 -> 200 3 fila(s)
      auditoria n:   INSERT clave 9 · <su correo>
      auditoria n+1: UPDATE clave 9 · <su correo>
      auditoria n+2: DELETE clave 9 · <su correo>
E16 GET    /api/inexistente        -> 404 No existe la ruta GET /api/inexistente
```

E10 y E11 no dejan fila en `auditoria`: el error anula la sentencia completa, incluido lo que hizo el
disparador AFTER.

## Errores frecuentes

| Mensaje | Causa | Corrección |
|---|---|---|
| `Defina SUPABASE_URL y SUPABASE_KEY en el archivo .env` | No existe `.env` o tiene otro nombre | Copiar `.env.example` como `.env` |
| `Credenciales inválidas` al iniciar sesión | Usuario sin confirmar o contraseña errada | Crear el usuario con **Auto Confirm User** |
| `Token inválido` con un token recién obtenido | La URL o la clave son de otro proyecto | Revisar `SUPABASE_URL` y `SUPABASE_KEY` |
| `Token vencido: inicie sesión de nuevo` | El token dura 3600 segundos | Iniciar sesión otra vez |
| La API entrega datos sin token válido, o Supabase marca la tabla como **Unrestricted** | No se ejecutó `postgres_03_seguridad.sql`: por defecto, Supabase otorga todos los privilegios de `public` a `anon` y `authenticated`, y sin RLS cualquiera con la clave pública lee y modifica | Ejecutar `postgres_03_seguridad.sql` |
| 403 `permission denied for table ...` (42501) | El rol no tiene GRANT sobre la tabla (por ejemplo, `matriculas` sin `GRANT ... TO authenticated`) | Revisar los GRANT de `postgres_03_seguridad.sql` |
| 500 y en la terminal `Could not find the table 'public.estudiantes'` | No se ejecutó `postgres_01_esquema.sql` | Ejecutarlo en SQL Editor |
| `email rate limit exceeded` en `/auth/registro` | Supabase limita los correos de confirmación | Crear el usuario desde el panel (paso 2) |

## Verificación

El código se ejecutó con Node.js 24 contra los mismos componentes que usa Supabase: PostgreSQL 17
(imagen `supabase/postgres`), Supabase Auth (GoTrue v2.198) y la API PostgREST v16.5. Las salidas del paso 5
son las obtenidas. `oracle_01_disparadores.sql` se ejecutó en Oracle Database 23ai Free.
