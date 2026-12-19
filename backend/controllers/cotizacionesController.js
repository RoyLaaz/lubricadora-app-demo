const Cotizacion = require('../models/Cotizacion');
const { enviarEmailCotizacion, enviarEmailNuevaCotizacionAdmin } = require('../utils/email');
const { objeto, texto, email, id, entero, opcion, ESTADOS, filtrosCotizaciones } = require('../utils/validacion');
const { responderError, registrarError, ErrorSolicitud } = require('../utils/errores');
const { correoHabilitado } = require('../config/seguridad');

const crearCotizacion = async (req, res) => {
  try {
    objeto(req.body, ['nombre_cliente', 'email_cliente', 'telefono_cliente', 'empresa_cliente', 'notas', 'items', 'captchaToken', 'recaptchaToken']);
    const { items } = req.body;
    if (!Array.isArray(items) || items.length < 1 || items.length > 100) throw new ErrorSolicitud(400, 'La cotización debe contener entre 1 y 100 productos');

    const datos = {
      usuario_id: req.usuario?.id || null,
      nombre_cliente: texto(req.body.nombre_cliente, 'Nombre', 100, true),
      email_cliente: email(req.body.email_cliente),
      telefono_cliente: texto(req.body.telefono_cliente, 'Teléfono', 20),
      empresa_cliente: texto(req.body.empresa_cliente, 'Empresa', 150),
      notas: texto(req.body.notas, 'Notas', 2000)
    };
    // Ignorar cualquier precio que envíe el cliente.
    const itemsValidados = items.map(item => ({
      producto_id: id(item?.producto_id),
      cantidad: entero(item?.cantidad, 'Cantidad', 1, 999)
    }));
    const cotizacion = await Cotizacion.crear(datos, itemsValidados);
    if (correoHabilitado()) {
      enviarEmailCotizacion(datos.email_cliente, datos.nombre_cliente, cotizacion)
        .catch(error => registrarError('Error al enviar email', error));
      enviarEmailNuevaCotizacionAdmin(cotizacion)
        .catch(error => registrarError('Error al enviar email admin', error));
    }
    return res.status(201).json({ mensaje: 'Cotización creada exitosamente', cotizacion });
  } catch (error) {
    return responderError(res, error, 'Error al crear cotización');
  }
};

const obtenerCotizacionPorId = async (req, res) => {
  try {
    const cotizacion = await Cotizacion.obtenerPorId(id(req.params.id));
    if (!cotizacion) throw new ErrorSolicitud(404, 'Cotización no encontrada');
    if (req.usuario.rol === 'cliente' && cotizacion.usuario_id !== req.usuario.id) {
      throw new ErrorSolicitud(403, 'No tienes permiso para ver esta cotización');
    }
    return res.json({ mensaje: 'Cotización obtenida exitosamente', cotizacion });
  } catch (error) {
    return responderError(res, error, 'Error al obtener cotización');
  }
};

const listarCotizaciones = async (req, res) => {
  try {
    const filtros = filtrosCotizaciones(req.query);
    if (req.usuario.rol === 'cliente') filtros.usuario_id = req.usuario.id;
    const cotizaciones = await Cotizacion.listar(filtros);
    return res.json({ mensaje: 'Cotizaciones obtenidas exitosamente', cantidad: cotizaciones.length, cotizaciones });
  } catch (error) {
    return responderError(res, error, 'Error al listar cotizaciones');
  }
};

const actualizarEstadoCotizacion = async (req, res) => {
  try {
    objeto(req.body, ['estado', 'comentario']);
    const cotizacionId = id(req.params.id);
    const estado = opcion(req.body.estado, 'Estado', ESTADOS);
    const comentario = texto(req.body.comentario, 'Comentario', 2000);
    const cotizacion = await Cotizacion.actualizarEstado(cotizacionId, estado, req.usuario.id, comentario);
    if (correoHabilitado()) {
      enviarEmailCotizacion(cotizacion.email_cliente, cotizacion.nombre_cliente, cotizacion)
        .catch(error => registrarError('Error al enviar email', error));
    }
    return res.json({ mensaje: 'Estado de cotización actualizado exitosamente', cotizacion });
  } catch (error) {
    return responderError(res, error, 'Error al actualizar cotización');
  }
};

const eliminarCotizacion = async (req, res) => {
  try {
    const cotizacionId = id(req.params.id);
    const cotizacion = await Cotizacion.obtenerPorId(cotizacionId);
    if (!cotizacion) throw new ErrorSolicitud(404, 'Cotización no encontrada');
    const eliminada = await Cotizacion.eliminar(cotizacionId);
    if (!eliminada) throw new ErrorSolicitud(409, 'No se puede eliminar una cotización pagada o inexistente');
    return res.json({ mensaje: 'Cotización eliminada exitosamente' });
  } catch (error) {
    return responderError(res, error, 'Error al eliminar cotización');
  }
};

const obtenerEstadisticas = async (req, res) => {
  try {
    const estadisticas = await Cotizacion.obtenerEstadisticas();
    return res.json({ mensaje: 'Estadísticas obtenidas exitosamente', estadisticas });
  } catch (error) {
    return responderError(res, error, 'Error al obtener estadísticas');
  }
};

const obtenerCotizacionesPorMes = async (req, res) => {
  try {
    const año = req.query.año === undefined ? new Date().getFullYear() : entero(req.query.año, 'Año', 2000, 2100);
    const datos = await Cotizacion.obtenerCotizacionesPorMes(año);
    return res.json({ mensaje: 'Datos obtenidos exitosamente', año, datos });
  } catch (error) {
    return responderError(res, error, 'Error al obtener datos');
  }
};

const obtenerProductosMasCotizados = async (req, res) => {
  try {
    const limite = req.query.limite === undefined ? 10 : entero(req.query.limite, 'Límite', 1, 100);
    const productos = await Cotizacion.obtenerProductosMasCotizados(limite);
    return res.json({ mensaje: 'Productos más cotizados obtenidos exitosamente', productos });
  } catch (error) {
    return responderError(res, error, 'Error al obtener productos');
  }
};

module.exports = {
  crearCotizacion, obtenerCotizacionPorId, listarCotizaciones, actualizarEstadoCotizacion,
  eliminarCotizacion, obtenerEstadisticas, obtenerCotizacionesPorMes, obtenerProductosMasCotizados
};
