# Sesión S11 · Interceptores, rutas protegidas y despliegue

Miércoles 2 de diciembre de 2026 · ruta `/s11` · autenticación con token contra `https://dummyjson.com/auth` o
contra el servidor propio de la clase (`npm run api`, base `/api`).

## Arranque

```
# En GitHub: Sync fork > Update branch
git pull
npm install

# Terminal 1
npx ng serve
# Terminal 2 (servidor propio con /auth)
npm run api

# http://localhost:4200/s11 con F12 > Red (filtro Fetch/XHR)
```

En StackBlitz: `stackblitz.com/github/USUARIO/iubclass`, `npm run api` en una segunda terminal (botón «+» del panel
de terminales) y `/s11` en la vista previa. Si el servidor propio no arranca, el selector «dummyjson» funciona igual.

Usuarios de prueba (los mismos en dummyjson y en el servidor propio):

| Usuario | Clave | Nombre |
|---|---|---|
| `emilys` | `emilyspass` | Emily Johnson |
| `michaelw` | `michaelwpass` | Michael Williams |
| `sophiab` | `sophiabpass` | Sophia Brown |

## Archivos

| Archivo | Diapositivas | Qué muestra |
|---|---|---|
| `src/app/app.config.ts` | 9, 30, 31 | `provideHttpClient(withInterceptors([...]))` y, comentadas, `withHashLocation()` y `withPreloading()` |
| `src/app/s11/interceptores.ts` | 7 a 12, 24, 25 | `tokenInterceptor`, `registroInterceptor`, `reintentoInterceptor` y `renovacionInterceptor` |
| `src/app/s11/sesion.service.ts` | 15, 16 | Sesión en una signal privada, `computed` de solo lectura, `localStorage`, `renovar()` |
| `src/app/s11/guards.ts` | 21 a 23 | `CanActivateFn` y `CanMatchFn` que redirigen al login con `?volver=` |
| `src/app/s11/login/login.ts` | 17, 18 | Formulario reactivo de ingreso, mensaje del 400 y vuelta a `?volver=` |
| `src/app/s11/perfil/perfil.ts` | 21, 24, 25 | Ruta con `canActivate`; `GET /auth/me` sin escribir la cabecera; «Token alterado» |
| `src/app/s11/tareas/tareas-protegidas.ts` | 22, 23 | Ruta con `canMatch`; `GET /auth/todos` |
| `src/app/s11/s11.ts` y `s11.routes.ts` | 5 | Vista padre: origen, estado de la sesión, menú y bitácora de peticiones |
| `api/servidor.mjs` | 23 | `/auth/login`, `/auth/me`, `/auth/refresh` y `/auth/<recurso>` protegidas con Bearer |

## Resultados que deben verse

| Acción | Resultado |
|---|---|
| `/s11/perfil` sin sesión | la barra queda en `/s11/login?volver=%2Fs11%2Fperfil` y no sale ninguna petición a `/auth/me` |
| Clave de 6 caracteres | el botón «Entrar» sigue deshabilitado |
| `emilys` con clave errada | POST `/auth/login` → 400 · «Invalid credentials» |
| `emilys / emilyspass` | 200 · vuelve a `/s11/perfil` · Emily Johnson · emily.johnson@x.dummyjson.com · admin |
| F12 > Red > `me` > Encabezados | `Authorization: Bearer eyJhbGciOiJIU…`; el POST de login no la lleva |
| `/s11/tareas` con sesión | 254 tareas · página 1 con 2 completas |
| Token de 1 minuto y «Recargar» pasado el minuto | bitácora: GET `/auth/me` 401 → POST `/auth/refresh` 200 → GET `/auth/me` 200; la hora de vencimiento cambia |
| «Token alterado» y «Recargar» (servidor propio) | 401 «invalid token», la sesión se cierra y el login muestra «La sesión se cerró: invalid token» |
| `/s11/tareas` sin sesión, en la compilación de producción | se descarga el archivo del login y no el de `tareas-protegidas` |
| `http://localhost:4200/api/auth/todos` en una pestaña nueva | 401 `{"message":"Access Token is required"}` |

## El servidor propio con autenticación

`api/servidor.mjs` imita la autenticación de dummyjson sin dependencias: firma los tokens JWT con HMAC SHA-256
(`node:crypto`). Las rutas públicas de la S10 no cambian: el Taller 09 sigue funcionando igual.

| Petición | Respuesta |
|---|---|
| `POST /auth/login` `{ username, password, expiresInMins }` | 200 con el usuario, `accessToken` y `refreshToken` · 400 «Invalid credentials» · 400 «Username and password required» |
| `GET /auth/me` con `Authorization: Bearer <accessToken>` | 200 con el usuario |
| `POST /auth/refresh` `{ refreshToken, expiresInMins }` | 200 con tokens nuevos · 401 «Refresh token required» |
| `GET /auth/products/1` (cualquier ruta pública con el prefijo `/auth`) | la misma respuesta de `/products/1`, pero exige el token |
| sin token · token vencido · token alterado | 401 «Access Token is required» · 401 «Token Expired!» · 401 «invalid token» |

Diferencias deliberadas con dummyjson: un token alterado responde 401 (dummyjson responde 500) y el `refreshToken`
no sirve como token de acceso. `expiresInMins` acepta fracciones (`0.25` son 15 segundos) para ver el vencimiento sin
esperar un minuto.

Error frecuente: si `npm run api` se dejó corriendo desde la S10, hay que detenerlo (Ctrl+C) y volver a iniciarlo para
que tome las rutas `/auth`. Sin reiniciar, `/api/auth/login` responde 404 «Ruta no encontrada».

## Compilar y publicar

```
npx ng build
# Output location: dist/iubClase
#   browser/                 lo que se publica (HTML, JS, CSS)
#   browser/index.csr.html   la página que debe responder el servidor en las rutas del router
```

Comprobado con un servidor de archivos estáticos sobre `dist/iubClase/browser`: sin configuración, `/tablero` responde
200 (está prerenderizada) y `/s10/tareas` y `/s11/tareas` responden 404 al recargar. Con *fallback* a
`index.csr.html`, las dos responden 200. La alternativa sin tocar el servidor es `withHashLocation()` en
`app.config.ts`: las direcciones pasan a ser `/#/s10/tareas`.

## Angular + NestJS

Ruta `/s11/nest` (pestaña «S11 · Angular + Nest» de la barra superior, o «4 · Angular + NestJS» dentro de `/s11`).
La aplicación Angular consume el backend NestJS de `api-nest/`: login con token JWT, CRUD de `estudiantes` sobre la
base local PGlite y auditoría que escribe un disparador de la base. La primera vez se instala el backend con
`npm --prefix api-nest install`.

### Cómo arrancar

```
# Terminal 1 · backend NestJS en http://localhost:3001 (crea la base en api-nest/datos/pglite)
npm run api:nest
# Terminal 2 · Angular; el proxy envía /nest/... a localhost:3001 y quita el prefijo
npx ng serve
# http://localhost:4200/s11/nest con F12 > Red (filtro Fetch/XHR)
```

`ng serve` lee `proxy.conf.json` solo al arrancar: si ya estaba en marcha antes de agregar la entrada `/nest`, se
detiene con Ctrl+C y se inicia otra vez. Sin ese reinicio, `/nest/auth/login` responde 404.

| Correo | Clave | Rol | Puede |
|---|---|---|---|
| `docente@lab.local` | `Docente.2026` | docente | todo, incluidos borrar y ver la auditoría |
| `estudiante@lab.local` | `Estudiante.2026` | estudiante | listar, crear y editar |

### Archivos

| Archivo | Qué muestra |
|---|---|
| `src/app/s11/nest/nest-sesion.service.ts` | Sesión con signals: `token`, `usuario`, `rol`, `estaAutenticado`, `esDocente`; `sessionStorage`; `describirError()` |
| `src/app/s11/nest/nest.interceptor.ts` | `nestInterceptor`: Bearer solo en URL `/nest`; 401 cierra la sesión y lleva al login; 403 deja el aviso |
| `src/app/s11/nest/nest.guards.ts` | `sesionNestGuard` y la *factory* `rolGuard('docente')` |
| `src/app/s11/nest/nest.routes.ts` | Rutas `login`, `estudiantes`, `auditoria` y `no-autorizado` con sus guards |
| `src/app/s11/nest/nest-api.service.ts` | `POST`, `PATCH` y `DELETE` con `observe: 'response'` para mostrar el código HTTP |
| `src/app/s11/nest/login/nest-login.ts` | Formulario reactivo y acceso rápido con los dos usuarios de prueba |
| `src/app/s11/nest/estudiantes/nest-estudiantes.ts` | Lista con `httpResource`, formulario de alta y edición, borrado con confirmación |
| `src/app/s11/nest/auditoria/nest-auditoria.ts` | Tabla de `GET /auditoria`: usuario, operación, fecha, datos antes y después |
| `src/app/s11/interceptores.ts` | `esRutaProtegida` excluye `/nest`: los interceptores de dummyjson no tocan las peticiones a Nest |

### Mapa de piezas frontend ↔ backend

| Angular (`src/app/s11/nest/`) | NestJS (`api-nest/src/`) y base | Qué controla cada lado |
|---|---|---|
| `nestInterceptor` agrega `Authorization: Bearer` | `JwtAuthGuard` (global) verifica firma y vencimiento | sin token válido el backend responde 401; el interceptor cierra la sesión |
| `sesionNestGuard` | `JwtAuthGuard` | el guard decide si se muestra la vista; el backend decide si entrega los datos |
| `rolGuard('docente')` | `RolesGuard` + `@Roles('docente')` | la vista de auditoría no se abre con rol estudiante; la petición directa recibe 403 |
| Validadores del formulario (`required`, `min`, `max`, `pattern`) | DTO con `class-validator` + `ValidationPipe` | el formulario evita el viaje; el DTO responde 400 si el dato llega mal por cualquier vía |
| Mensaje 422 mostrado en la vista | disparador BEFORE `fn_validar_estudiante` (SQLSTATE P0001) | la regla «nombre y apellido» vive en la base y protege la tabla aunque se escriba sin la API |
| Mensaje 409 mostrado en la vista | `PRIMARY KEY` y `FOREIGN KEY` (SQLSTATE 23505 y 23503) | id repetido, programa inexistente o estudiante con matrículas |
| Vista de auditoría | disparador AFTER `trg_estudiantes_auditar` | cada INSERT, UPDATE y DELETE deja una fila con el correo del token |

El botón «Borrar» se muestra también con rol estudiante. Ocultarlo sería una comodidad de la interfaz, no un control
de acceso: cualquiera puede enviar `DELETE /estudiantes/1` con curl o desde F12. El control real es `RolesGuard` en el
backend, que responde 403 sin importar de dónde venga la petición. El guard del frontend no reemplaza al del backend.

### Recorrido de demostración

Resultados verificados el 2 de diciembre de 2026 con la base semilla (8 estudiantes).

| Paso | Resultado esperado |
|---|---|
| Abrir `/s11/nest/estudiantes` sin sesión | la barra queda en `/s11/nest/login?returnUrl=%2Fs11%2Fnest%2Festudiantes`; no sale ninguna petición |
| «Entrar como estudiante» | POST `/nest/auth/login` 200; vuelve a Estudiantes con 8 filas; barra «rol estudiante» |
| Crear id 950, nombre `Ana` | `422 · El nombre «Ana» debe incluir al menos un nombre y un apellido (SQLSTATE P0001)` |
| Crear id 950, nombre `Laura Gómez Pérez` | `201 · Estudiante 950 creado como «Laura Gómez Pérez»`; la lista pasa a 9 filas |
| Crear otra vez el id 950 | `409 · duplicate key value violates unique constraint "estudiantes_pkey" (SQLSTATE 23505)` |
| Semestre 11 y casilla «Enviar aunque el formulario sea inválido» | `400 · semestre debe estar entre 1 y 10` (mensaje del DTO) |
| Editar 950, semestre 5 | `200 · Estudiante 950 actualizado: «Laura Gómez Pérez», semestre 5` |
| Borrar 950 con rol estudiante | `403 · Esta ruta exige el rol docente; su rol es estudiante`; el aviso se repite en la barra superior |
| Pestaña «Auditoría (docente)» con rol estudiante | `rolGuard` lleva a `/s11/nest/no-autorizado?requerido=docente&ruta=%2Fs11%2Fnest%2Fauditoria` |
| Cerrar sesión, «Entrar como docente», borrar 950 | `204 · Estudiante 950 borrado` |
| Auditoría con rol docente | primera fila: `DELETE · estudiantes/950 · docente@lab.local`, con la fila completa en «Datos antes» y `null` en «Datos después»; debajo, el UPDATE y el INSERT de `estudiante@lab.local` |
| F12 > Aplicación > Almacenamiento de sesión: alterar los últimos caracteres de `access_token` y recargar | 401; el login muestra «La sesión se cerró: 401 · Token inválido: la firma no coincide» |
| `http://localhost:4200/nest/estudiantes` en una pestaña nueva | 401 `{"estado":401,"mensaje":"Falta el encabezado Authorization: Bearer <token>"}` |

En la bitácora de `/s11` (parte inferior) quedan anotadas también las peticiones a `/nest/...`, porque
`registroInterceptor` registra todas las peticiones; `nestInterceptor` es el último de la lista en `app.config.ts`.
