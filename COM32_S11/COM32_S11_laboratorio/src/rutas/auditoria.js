// Consulta de la auditoría · /api/auditoria (solo lectura)
//   GET /?tabla=estudiantes&limite=20
// La tabla auditoria la escribe únicamente la función fn_auditar del
// disparador. El rol authenticated solo tiene SELECT sobre ella.
import { Router } from 'express';
import { autenticar } from '../middleware/autenticar.js';
import { clienteDelUsuario } from '../supabase.js';

const router = Router();
router.use(autenticar);

router.get('/', async (req, res) => {
  const limite = Math.min(Number(req.query.limite) || 20, 100);
  let consulta = clienteDelUsuario(req.token)
    .from('auditoria')
    .select('id_auditoria, tabla, operacion, clave, usuario, fecha, datos_antes, datos_despues')
    .order('id_auditoria', { ascending: false })
    .limit(limite);
  if (req.query.tabla) consulta = consulta.eq('tabla', req.query.tabla);
  const { data, error } = await consulta;
  if (error) throw error;
  res.json(data);
});

export default router;
