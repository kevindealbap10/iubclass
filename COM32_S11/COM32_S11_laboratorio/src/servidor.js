// Servidor Express · COM32 S11
// Recorrido de una petición, en el orden en que se registran las piezas:
//   express.json()        convierte el cuerpo JSON en req.body
//   registrarPeticiones   middleware 1: escribe una línea por petición
//   express.static        sirve public/index.html (consola de pruebas)
//   /auth                 registro e inicio de sesión (sin token)
//   /api/...              rutas CRUD; cada router exige autenticar (middleware 2)
//   rutaNoEncontrada      404 si ninguna ruta respondió
//   manejarErrores        middleware 3: convierte cualquier error en JSON
import './config.js';      // primero: carga .env antes de que supabase.js lo lea
import express from 'express';
import { registrarPeticiones } from './middleware/registro.js';
import { manejarErrores, rutaNoEncontrada } from './middleware/errores.js';
import rutasAuth from './rutas/auth.js';
import rutasEstudiantes from './rutas/estudiantes.js';
import rutasMatriculas from './rutas/matriculas.js';
import rutasAuditoria from './rutas/auditoria.js';

const app = express();

app.use(express.json());
app.use(registrarPeticiones);
app.use(express.static('public'));

app.get('/salud', (req, res) => res.json({ estado: 'ok' }));
app.use('/auth', rutasAuth);
app.use('/api/estudiantes', rutasEstudiantes);
app.use('/api/matriculas', rutasMatriculas);
app.use('/api/auditoria', rutasAuditoria);

app.use(rutaNoEncontrada);
app.use(manejarErrores);

const puerto = Number(process.env.PORT) || 3000;
app.listen(puerto, () => {
  console.log(`Servidor COM32 S11 escuchando en el puerto ${puerto}`);
});
