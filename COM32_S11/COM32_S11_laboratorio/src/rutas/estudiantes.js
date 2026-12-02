// CRUD de estudiantes · /api/estudiantes
//   GET    /            lista (filtro opcional ?programa=DSW)
//   GET    /:id         un estudiante
//   POST   /            crea          -> 201
//   PUT    /:id         modifica      -> 200
//   DELETE /:id         borra         -> 204
// Todas las rutas pasan antes por autenticar (router.use). Cada consulta usa
// el cliente del usuario: los disparadores de la tabla registran su correo.
// Las reglas de datos (nombre normalizado, semestre que no baja) NO se
// programan aquí: las aplica el disparador trg_estudiantes_validar, y el
// manejador de errores traduce su RAISE EXCEPTION (P0001) a 422.
import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { errorHttp } from '../middleware/errores.js';
import { clienteDelUsuario } from '../supabase.js';

const router = Router();
router.use(autenticar);

const CAMPOS = ['id_estudiante', 'nombre', 'cod_programa', 'semestre', 'estado'];
const EDITABLES = ['nombre', 'cod_programa', 'semestre', 'estado'];

// Copia del cuerpo solo los campos permitidos.
function tomar(body, campos) {
  const fila = {};
  for (const c of campos) if (body?.[c] !== undefined) fila[c] = body[c];
  return fila;
}

function leerId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw errorHttp(400, 'El id debe ser un entero positivo');
  return id;
}

router.get('/', async (req, res) => {
  let consulta = clienteDelUsuario(req.token)
    .from('estudiantes').select('*').order('id_estudiante');
  if (req.query.programa) consulta = consulta.eq('cod_programa', req.query.programa);
  const { data, error } = await consulta;
  if (error) throw error;
  res.json(data);
});

router.get('/:id', async (req, res) => {
  const id = leerId(req);
  const { data, error } = await clienteDelUsuario(req.token)
    .from('estudiantes').select('*').eq('id_estudiante', id).maybeSingle();
  if (error) throw error;
  if (!data) throw errorHttp(404, `No existe el estudiante ${id}`);
  res.json(data);
});

router.post('/', async (req, res) => {
  const fila = tomar(req.body, CAMPOS);
  const faltan = ['id_estudiante', 'nombre', 'cod_programa', 'semestre'].filter((c) => fila[c] === undefined);
  if (faltan.length) throw errorHttp(400, `Faltan campos: ${faltan.join(', ')}`);
  const { data, error } = await clienteDelUsuario(req.token)
    .from('estudiantes').insert(fila).select().single();
  if (error) throw error;
  res.status(201).json(data);
});

router.put('/:id', async (req, res) => {
  const id = leerId(req);
  const cambios = tomar(req.body, EDITABLES);
  if (!Object.keys(cambios).length) {
    throw errorHttp(400, `Envíe al menos uno de: ${EDITABLES.join(', ')}`);
  }
  const { data, error } = await clienteDelUsuario(req.token)
    .from('estudiantes').update(cambios).eq('id_estudiante', id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw errorHttp(404, `No existe el estudiante ${id}`);
  res.json(data);
});

router.delete('/:id', async (req, res) => {
  const id = leerId(req);
  const { data, error } = await clienteDelUsuario(req.token)
    .from('estudiantes').delete().eq('id_estudiante', id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw errorHttp(404, `No existe el estudiante ${id}`);
  res.status(204).end();
});

export default router;
