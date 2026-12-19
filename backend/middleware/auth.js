const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const { rolPermitido } = require('../config/seguridad');
const { registrarError } = require('../utils/errores');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) throw new Error('JWT_SECRET no está configurado');

function autenticarError(res) {
  return res.status(401).json({ error: 'Autenticación requerida', mensaje: 'Inicia sesión nuevamente' });
}

const verificarToken = async (req, res, next) => {
  try {
    const autorizacion = req.headers.authorization;
    if (typeof autorizacion !== 'string' || !/^Bearer \S+$/i.test(autorizacion) || autorizacion.length > 4096) {
      return autenticarError(res);
    }
    const decoded = jwt.verify(autorizacion.split(' ')[1], JWT_SECRET, { algorithms: ['HS256'], maxAge: '2h' });
    if (!Number.isSafeInteger(decoded?.id) || decoded.id < 1 || decoded.id > 2147483647) return autenticarError(res);
    const usuario = await Usuario.obtenerPorId(decoded.id);
    if (!usuario || !rolPermitido(usuario.rol)) return autenticarError(res);
    req.usuario = usuario;
    return next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) return autenticarError(res);
    registrarError('Error al verificar token', error);
    return res.status(500).json({ error: 'Error de autenticación', mensaje: 'Ha ocurrido un error interno' });
  }
};

const verificarTokenOpcional = (req, res, next) => {
  if (req.headers.authorization === undefined) return next();
  return verificarToken(req, res, next);
};

const verificarAdmin = (req, res, next) => {
  if (req.usuario?.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado', mensaje: 'Necesita permisos de administrador para realizar esta acción' });
  }
  return next();
};

const verificarPanelAdmin = (req, res, next) => {
  if (!['admin', 'admin_demo'].includes(req.usuario?.rol)) {
    return res.status(403).json({ error: 'Acceso denegado', mensaje: 'No tienes permisos para acceder al panel' });
  }
  return next();
};

const generarToken = (usuario) => jwt.sign(
  { id: usuario.id },
  JWT_SECRET,
  { algorithm: 'HS256', expiresIn: '2h' }
);

module.exports = { verificarToken, verificarTokenOpcional, verificarAdmin, verificarPanelAdmin, generarToken };
