const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET no está configurado');
}

// Middleware para verificar token JWT
const verificarToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        error: 'Token no proporcionado',
        mensaje: 'Debe iniciar sesión para acceder a este recurso'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const usuario = await Usuario.obtenerPorId(decoded.id);

    if (!usuario) {
      return res.status(401).json({ 
        error: 'Usuario no encontrado',
        mensaje: 'El token es válido pero el usuario no existe'
      });
    }

    req.usuario = usuario;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Token inválido',
        mensaje: 'El token proporcionado no es válido'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expirado',
        mensaje: 'Su sesión ha expirado, por favor inicie sesión nuevamente'
      });
    }
    return res.status(500).json({ 
      error: 'Error al verificar token',
      mensaje: error.message 
    });
  }
};

// Middleware de autenticación opcional
const verificarTokenOpcional = (req, res, next) => {
  const authorization = req.headers.authorization;

  // Si no existe un token, continuar como invitado
  if (!authorization) {
    return next();
  }

  // Validar el formato de la autorización
  if (!/^Bearer \S+$/i.test(authorization)) {
    return res.status(401).json({
      error: 'Autorización inválida',
      mensaje: 'El formato del token no es válido'
    });
  }

  // Si existe un token, verificarlo
  return verificarToken(req, res, next);
};

// Middleware para verificar rol de administrador
const verificarAdmin = (req, res, next) => {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ 
      error: 'Acceso denegado',
      mensaje: 'Necesita permisos de administrador para realizar esta acción'
    });
  }
  next();
};

const verificarPanelAdmin = (req, res, next) => {
  const rolesPermitidos = ['admin', 'admin_demo'];

  if (!rolesPermitidos.includes(req.usuario?.rol)) {
    return res.status(403).json({
      error: 'Acceso denegado',
      mensaje: 'No tienes permisos para acceder al panel'
    });
  }

  next();
};

// Función para generar token JWT
const generarToken = (usuario) => {
  return jwt.sign(
    { 
      id: usuario.id, 
      email: usuario.email, 
      rol: usuario.rol 
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

module.exports = {
  verificarToken,
  verificarTokenOpcional,
  verificarAdmin,
  verificarPanelAdmin,
  generarToken,
  JWT_SECRET
};