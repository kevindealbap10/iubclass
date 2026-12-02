// CRUD de matrículas · /api/matriculas · ANDAMIO DEL TALLER 11 (punto P3)
// Tome como modelo src/rutas/estudiantes.js. La validación de datos la hacen
// los disparadores que usted crea en Supabase (punto P2); estas rutas no
// repiten esas reglas.
import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { errorHttp } from '../middleware/errores.js';
import { clienteDelUsuario } from '../supabase.js';

const router = Router();

// 1. Proteja todas las rutas del router con el middleware autenticar.

// 2. Defina los campos que se aceptan al crear (id_matricula, id_estudiante,
//    cod_asignatura, periodo, nota_c1, nota_c2, nota_c3) y los editables
//    (solo las tres notas). La columna definitiva nunca se envía: es generada.

// 3. GET /         lista ordenada por id_matricula; filtro opcional ?periodo=2026-III

// 4. POST /        exige id_matricula, id_estudiante, cod_asignatura y periodo -> 201

// 5. PUT /:id      modifica solo notas; 404 si la matrícula no existe

// 6. DELETE /:id   204 si borró; 404 si la matrícula no existe

export default router;
