// Solo los mensajes creados por ErrorSolicitud se devuelven al cliente.
class ErrorSolicitud extends Error {
  constructor(statusCode, mensaje) {
    super(mensaje);
    this.name = 'ErrorSolicitud';
    this.statusCode = statusCode;
  }
}

function registrarError(contexto, error) {
  // No registrar SQL, cuerpos de peticiones, tokens, credenciales ni detalles de terceros.
  const codigo = typeof error?.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(error.code)
    ? error.code : 'INTERNO';
  console.error(contexto, { codigo });
}

function responderError(res, error, contexto) {
  if (error instanceof ErrorSolicitud) {
    return res.status(error.statusCode).json({ error: contexto, mensaje: error.message });
  }
  if (error?.code === '23505') {
    return res.status(409).json({ error: contexto, mensaje: 'Ya existe un registro con esos datos' });
  }
  if (['22001', '22003', '22P02', '22007', '22008', '23502', '23514'].includes(error?.code)) {
    return res.status(400).json({ error: contexto, mensaje: 'Los datos proporcionados no son válidos' });
  }
  registrarError(contexto, error);
  return res.status(500).json({ error: contexto, mensaje: 'Ha ocurrido un error interno' });
}

module.exports = { ErrorSolicitud, registrarError, responderError };
