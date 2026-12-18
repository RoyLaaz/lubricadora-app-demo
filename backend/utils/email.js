const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const Usuario = require('../models/Usuario');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET no está configurado');
}

/* ======================================================
   JWT · MIDDLEWARES
====================================================== */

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

// Generar token JWT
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

/* ======================================================
   EMAIL · CONFIGURACIÓN
====================================================== */

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true solo si usas 465
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/* ======================================================
   EMAIL · CLIENTE
====================================================== */

const enviarEmailCotizacion = async (email, nombre, cotizacion) => {
  await transporter.sendMail({
    from: `"Lubricadora" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Hemos recibido tu cotización',
    html: `
      <h2>Hola ${nombre}</h2>
      <p>Gracias por contactarnos.</p>
      <p><strong>N° de Cotización:</strong> ${cotizacion.id}</p>
      <p>En breve un asesor se comunicará contigo.</p>
      <hr />
      <small>Este es un correo automático, por favor no responder.</small>
    `
  });
};

/* ======================================================
   EMAIL · ADMIN
====================================================== */

const enviarEmailNuevaCotizacionAdmin = async (cotizacion) => {
  await transporter.sendMail({
    from: `"Sistema Lubricadora" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_ADMIN,
    subject: 'Nueva cotización recibida',
    html: `
      <h2>Nueva cotización</h2>
      <p><strong>Cliente:</strong> ${cotizacion.nombre_cliente}</p>
      <p><strong>Email:</strong> ${cotizacion.email_cliente}</p>
      <p><strong>ID:</strong> ${cotizacion.id}</p>
    `
  });
};

/* ======================================================
   EXPORTS (🔥 CLAVE 🔥)
====================================================== */

module.exports = {
  // JWT
  verificarToken,
  verificarAdmin,
  generarToken,
  JWT_SECRET,

  // EMAIL
  enviarEmailCotizacion,
  enviarEmailNuevaCotizacionAdmin
};
