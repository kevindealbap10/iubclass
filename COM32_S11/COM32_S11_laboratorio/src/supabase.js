// Clientes de Supabase.
// La API de Supabase (PostgREST) recibe cada petición por HTTPS. No se abre
// una conexión TCP a PostgreSQL: por eso el servidor funciona en StackBlitz.
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const clave = process.env.SUPABASE_KEY;
if (!url || !clave) {
  throw new Error('Defina SUPABASE_URL y SUPABASE_KEY en el archivo .env (copie .env.example)');
}

// El servidor no guarda sesiones: cada petición trae su propio token.
const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

// Cliente sin usuario: iniciar sesión y validar tokens.
export const clienteAnonimo = createClient(url, clave, opciones);

// Cliente que actúa en nombre del usuario: envía su token a la API.
// Con ese token PostgreSQL usa el rol authenticated, aplica las políticas RLS
// y auth.jwt() devuelve el correo que fn_auditar escribe en auditoria.
export function clienteDelUsuario(token) {
  return createClient(url, clave, {
    ...opciones,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}
