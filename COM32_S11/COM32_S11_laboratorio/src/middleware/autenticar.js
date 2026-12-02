// Middleware 2 · Autenticación con el token (JWT) de Supabase Auth.
// Un JWT tiene tres partes separadas por punto: encabezado.carga.firma.
// La carga (payload) es JSON en base64url: sub (id del usuario), email,
// role ('authenticated') y exp (vencimiento en segundos desde 1970).
// La firma solo la puede comprobar Supabase Auth.
//
// Pasos. Si alguno falla, responde 401 y la ruta no se ejecuta:
//   1. Debe venir el encabezado  Authorization: Bearer <token>
//   2. El token debe tener tres partes y una carga JSON legible
//   3. exp no puede estar en el pasado (token vencido)
//   4. Supabase Auth confirma la firma y devuelve el usuario
//   5. Se guarda el usuario en req.usuario y se llama a next()
import { clienteAnonimo } from '../supabase.js';

function noAutorizado(res, mensaje) {
  res.set('WWW-Authenticate', 'Bearer');
  return res.status(401).json({ error: mensaje });
}

function leerCarga(token) {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function autenticar(req, res, next) {
  // 1
  const [esquema, token] = (req.get('Authorization') ?? '').split(' ');
  if (esquema !== 'Bearer' || !token) {
    return noAutorizado(res, 'Falta el encabezado Authorization: Bearer <token>');
  }
  // 2
  const carga = leerCarga(token);
  if (!carga) {
    return noAutorizado(res, 'Token mal formado');
  }
  // 3
  if (typeof carga.exp === 'number' && carga.exp * 1000 <= Date.now()) {
    return noAutorizado(res, 'Token vencido: inicie sesión de nuevo');
  }
  // 4
  const { data, error } = await clienteAnonimo.auth.getUser(token);
  if (error || !data?.user) {
    return noAutorizado(res, 'Token inválido');
  }
  // 5
  req.usuario = { id: data.user.id, email: data.user.email };
  req.token = token;
  next();
}
