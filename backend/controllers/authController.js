const Usuario = require('../models/Usuario');
const { generarToken } = require('../middleware/auth');
const { objeto, texto, email, clave } = require('../utils/validacion');
const { responderError, ErrorSolicitud } = require('../utils/errores');
const { rolPermitido, modoDemo } = require('../config/seguridad');

function datosPublicos(usuario) {
  const { id, nombre, email, rol, telefono, empresa } = usuario;
  return { id, nombre, email, rol, telefono, empresa };
}

const registrar = async (req, res) => {
  try {
    if (modoDemo()) throw new ErrorSolicitud(403, 'El registro está deshabilitado en modo demostrativo');
    objeto(req.body, ['nombre', 'email', 'password', 'telefono', 'empresa']);
    const nombre = texto(req.body.nombre, 'Nombre', 100, true);
    const correo = email(req.body.email);
    const password = clave(req.body.password, true);
    const telefono = texto(req.body.telefono, 'Teléfono', 20);
    const empresa = texto(req.body.empresa, 'Empresa', 150);
    if (await Usuario.obtenerPorEmail(correo)) throw new ErrorSolicitud(409, 'Ya existe una cuenta con este email');
    // El cliente nunca elige su rol.
    const usuario = await Usuario.crear(nombre, correo, password, 'cliente', telefono, empresa);
    return res.status(201).json({ mensaje: 'Usuario registrado exitosamente', usuario: datosPublicos(usuario), token: generarToken(usuario) });
  } catch (error) {
    return responderError(res, error, 'Error al registrar usuario');
  }
};

const login = async (req, res) => {
  try {
    objeto(req.body, ['email', 'password']);
    const correo = email(req.body.email);
    const password = clave(req.body.password);
    const usuario = await Usuario.obtenerPorEmail(correo);
    if (!usuario || !(await Usuario.verificarPassword(password, usuario.password)) || !rolPermitido(usuario.rol)) {
      throw new ErrorSolicitud(401, 'Email o contraseña incorrectos');
    }
    return res.json({ mensaje: 'Login exitoso', usuario: datosPublicos(usuario), token: generarToken(usuario) });
  } catch (error) {
    return responderError(res, error, 'Error al iniciar sesión');
  }
};

const obtenerPerfil = async (req, res) => {
  return res.json({ usuario: datosPublicos(req.usuario) });
};

const actualizarPerfil = async (req, res) => {
  try {
    if (modoDemo() || req.usuario.rol === 'admin_demo') throw new ErrorSolicitud(403, 'El perfil demostrativo es de solo lectura');
    const usuario = await Usuario.actualizar(req.usuario.id, req.body);
    if (!usuario) throw new ErrorSolicitud(404, 'Usuario no encontrado');
    return res.json({ mensaje: 'Perfil actualizado exitosamente', usuario: datosPublicos(usuario) });
  } catch (error) {
    return responderError(res, error, 'Error al actualizar perfil');
  }
};

module.exports = { registrar, login, obtenerPerfil, actualizarPerfil };
