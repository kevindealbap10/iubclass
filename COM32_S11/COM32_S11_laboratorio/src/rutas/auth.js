// Rutas de autenticación: registro, inicio de sesión y usuario actual.
import { Router } from 'express';
import { clienteAnonimo } from '../supabase.js';
import { autenticar } from '../middleware/autenticar.js';
import { errorHttp } from '../middleware/errores.js';

const router = Router();

function credenciales(body) {
  const { email, password } = body ?? {};
  if (!email || !password) throw errorHttp(400, 'Envíe email y password en el cuerpo JSON');
  return { email, password };
}

// POST /auth/registro · crea el usuario en Supabase Auth.
// Si el proyecto exige confirmar el correo, no devuelve token hasta confirmar.
router.post('/registro', async (req, res) => {
  const { data, error } = await clienteAnonimo.auth.signUp(credenciales(req.body));
  if (error) throw errorHttp(400, error.message);
  res.status(201).json({
    id: data.user?.id,
    email: data.user?.email,
    confirmado: Boolean(data.session),
  });
});

// POST /auth/login · devuelve el token de acceso (JWT) y su duración.
router.post('/login', async (req, res) => {
  const { data, error } = await clienteAnonimo.auth.signInWithPassword(credenciales(req.body));
  if (error) throw errorHttp(401, 'Credenciales inválidas');
  res.json({
    access_token: data.session.access_token,
    token_type: 'bearer',
    expires_in: data.session.expires_in,
    usuario: data.user.email,
  });
});

// GET /auth/yo · ruta protegida: muestra lo que el middleware dejó en req.usuario.
router.get('/yo', autenticar, (req, res) => {
  res.json(req.usuario);
});

export default router;
