// Middleware 3 · Manejo de errores.
// Express reconoce un manejador de errores porque tiene CUATRO parámetros
// (err, req, res, next). Se registra al final, después de las rutas.
// En Express 5, si una ruta async lanza un error (throw), Express lo envía
// aquí sin necesidad de try/catch.
//
// Los errores de PostgreSQL llegan con su código SQLSTATE en err.code.
// La tabla traduce cada código al estado HTTP que corresponde:
const ESTADO_POR_CODIGO = {
  'P0001': 422,  // RAISE EXCEPTION de un disparador: regla de validación
  '23505': 409,  // clave primaria o UNIQUE repetida
  '23503': 409,  // clave foránea: la fila está referenciada o la referencia no existe
  '23514': 400,  // restricción CHECK
  '23502': 400,  // NOT NULL
  '22P02': 400,  // valor con tipo inválido (texto donde va un número)
  '22003': 400,  // número fuera del rango del tipo
  '42501': 403,  // permiso denegado: falta GRANT o política RLS
};

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.originalUrl}` });
}

export function manejarErrores(err, req, res, next) {
  // err.estado lo ponen las rutas; err.status lo pone express.json() si el
  // cuerpo no es JSON válido.
  const estado = err.estado ?? err.status ?? ESTADO_POR_CODIGO[err.code] ?? 500;
  if (estado >= 500) {
    console.error(err);
    return res.status(estado).json({ error: 'Error interno del servidor' });
  }
  res.status(estado).json({ error: err.message, codigo: err.code });
}

// Error con estado HTTP propio, para las validaciones de las rutas.
export function errorHttp(estado, mensaje) {
  return Object.assign(new Error(mensaje), { estado });
}
