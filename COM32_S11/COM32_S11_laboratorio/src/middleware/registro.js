// Middleware 1 · Registro de peticiones.
// Un middleware es una función (req, res, next). Express la ejecuta en el
// orden en que se registró con app.use(). Si no responde, debe llamar a next()
// para pasar la petición al siguiente.
// Este middleware no responde: anota la hora de llegada y, cuando la
// respuesta termina (evento 'finish'), escribe una línea en la consola.
export function registrarPeticiones(req, res, next) {
  const inicio = Date.now();
  res.on('finish', () => {
    const hora = new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota', hour12: false });
    const quien = req.usuario?.email ?? 'sin usuario';
    const ms = Date.now() - inicio;
    console.log(`${hora} ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms} ms) ${quien}`);
  });
  next();
}
