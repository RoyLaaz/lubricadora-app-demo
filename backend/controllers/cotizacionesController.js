const Cotizacion = require('../models/Cotizacion');
const { enviarEmailCotizacion, enviarEmailNuevaCotizacionAdmin } = require('../utils/email');


// Crear cotización
const crearCotizacion = async (req, res) => {
  try {
    const { nombre_cliente, email_cliente, telefono_cliente, empresa_cliente, notas, items } = req.body;

    // Validaciones
    if (!nombre_cliente || !email_cliente || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        error: 'Datos incompletos',
        mensaje: 'Nombre, email y al menos un producto son requeridos' 
      });
    }

    const datos = {
      usuario_id: req.usuario?.id || null,
      nombre_cliente,
      email_cliente,
      telefono_cliente,
      empresa_cliente,
      notas
    };

    const nuevaCotizacion = await Cotizacion.crear(datos, items);

    if (process.env.EMAIL_ENABLED === 'true') {
      enviarEmailCotizacion(
        email_cliente,
        nombre_cliente,
        nuevaCotizacion
      ).catch(err => {
        console.error('Error al enviar email:', err.message);
      });

      enviarEmailNuevaCotizacionAdmin(
        nuevaCotizacion
      ).catch(err => {
        console.error('Error al enviar email admin:', err.message);
      });
    }

    res.status(201).json({
      mensaje: 'Cotización creada exitosamente',
      cotizacion: nuevaCotizacion
    });

  } catch (error) {
    if ([400, 409].includes(error.statusCode)) {
      return res.status(error.statusCode).json({
        error: 'Cotización inválida',
        mensaje: error.message
      });
    }

    if (error.code === '22003') {
      return res.status(400).json({
        error: 'Importe fuera de rango',
        mensaje: 'El importe supera el límite permitido'
      });
    }

    console.error('Error al crear cotización:', error);

    return res.status(500).json({
      error: 'Error al crear cotización',
      mensaje: 'No fue posible procesar la cotización'
    });
  }
};

// Obtener cotización por ID
const obtenerCotizacionPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const cotizacion = await Cotizacion.obtenerPorId(id);

    if (!cotizacion) {
      return res.status(404).json({ 
        error: 'Cotización no encontrada',
        mensaje: `No existe una cotización con ID ${id}` 
      });
    }

    // Si es cliente, solo puede ver sus propias cotizaciones
    if (req.usuario.rol === 'cliente' && cotizacion.usuario_id !== req.usuario.id) {
      return res.status(403).json({ 
        error: 'Acceso denegado',
        mensaje: 'No tienes permiso para ver esta cotización' 
      });
    }

    res.json({
      mensaje: 'Cotización obtenida exitosamente',
      cotizacion
    });

  } catch (error) {
    console.error('Error al obtener cotización:', error);
    res.status(500).json({ 
      error: 'Error al obtener cotización',
      mensaje: error.message 
    });
  }
};

// Listar cotizaciones
const listarCotizaciones = async (req, res) => {
  try {
    const filtros = {
      estado: req.query.estado,
      fecha_desde: req.query.fecha_desde,
      fecha_hasta: req.query.fecha_hasta,
      limite: req.query.limite ? parseInt(req.query.limite) : null,
      offset: req.query.offset ? parseInt(req.query.offset) : null
    };

    // Si es cliente, solo ver sus cotizaciones
    if (req.usuario.rol === 'cliente') {
      filtros.usuario_id = req.usuario.id;
    }

    const cotizaciones = await Cotizacion.listar(filtros);

    res.json({
      mensaje: 'Cotizaciones obtenidas exitosamente',
      cantidad: cotizaciones.length,
      cotizaciones
    });

  } catch (error) {
    console.error('Error al listar cotizaciones:', error);
    res.status(500).json({ 
      error: 'Error al listar cotizaciones',
      mensaje: error.message 
    });
  }
};

// Actualizar estado de cotización (solo admin)
const actualizarEstadoCotizacion = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, comentario } = req.body;

    const cotizacionId = Number(id);

    if (
      !Number.isInteger(cotizacionId) ||
      cotizacionId <= 0 ||
      cotizacionId > 2147483647
    ) {
      return res.status(400).json({
        error: 'Identificador inválido',
        mensaje: 'El ID de la cotización no es válido'
      });
    }

    const estadosValidos = [
      'pendiente',
      'en_proceso',
      'cotizado',
      'pagado',
      'rechazado'
    ];

    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({
        error: 'Estado inválido',
        mensaje: 'El estado proporcionado no es válido'
      });
    }

    // Ejecutar la operación transaccional
    const cotizacionActualizada =
      await Cotizacion.actualizarEstado(
        cotizacionId,
        estado,
        req.usuario.id,
        comentario
      );

    // Enviar correo solo después de confirmar la transacción
    if (process.env.EMAIL_ENABLED === 'true') {
      enviarEmailCotizacion(
        cotizacionActualizada.email_cliente,
        cotizacionActualizada.nombre_cliente,
        cotizacionActualizada
      ).catch(error => {
        console.error('Error al enviar email:', error.message);
      });
    }

    return res.status(200).json({
      mensaje: 'Estado de cotización actualizado exitosamente',
      cotizacion: cotizacionActualizada
    });

  } catch (error) {
    console.error('Error al actualizar estado:', error);

    const status = [400, 404, 409].includes(error.statusCode)
      ? error.statusCode
      : 500;

    return res.status(status).json({
      error: 'Error al actualizar cotización',
      mensaje: status === 500
        ? 'Ha ocurrido un error interno'
        : error.message
    });
  }
};

// Eliminar cotización (solo admin)
const eliminarCotizacion = async (req, res) => {
  try {
    const { id } = req.params;

    const cotizacion = await Cotizacion.obtenerPorId(id);
    if (!cotizacion) {
      return res.status(404).json({ 
        error: 'Cotización no encontrada',
        mensaje: `No existe una cotización con ID ${id}` 
      });
    }

    const cotizacionEliminada = await Cotizacion.eliminar(id);

    if (!cotizacionEliminada) {
      return res.status(409).json({
        mensaje: 'No se puede eliminar una cotización pagada o inexistente'
      });
    }

    res.json({
      mensaje: 'Cotización eliminada exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar cotización:', error);
    res.status(500).json({ 
      error: 'Error al eliminar cotización',
      mensaje: error.message 
    });
  }
};

// Obtener estadísticas generales (solo admin)
const obtenerEstadisticas = async (req, res) => {
  try {
    const estadisticas = await Cotizacion.obtenerEstadisticas();

    res.json({
      mensaje: 'Estadísticas obtenidas exitosamente',
      estadisticas
    });

  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({ 
      error: 'Error al obtener estadísticas',
      mensaje: error.message 
    });
  }
};

// Obtener cotizaciones por mes (solo admin)
const obtenerCotizacionesPorMes = async (req, res) => {
  try {
    const año = req.query.año || new Date().getFullYear();
    const datos = await Cotizacion.obtenerCotizacionesPorMes(año);

    res.json({
      mensaje: 'Datos obtenidos exitosamente',
      año,
      datos
    });

  } catch (error) {
    console.error('Error al obtener cotizaciones por mes:', error);
    res.status(500).json({ 
      error: 'Error al obtener datos',
      mensaje: error.message 
    });
  }
};

// Obtener productos más cotizados (solo admin)
const obtenerProductosMasCotizados = async (req, res) => {
  try {
    const limite = req.query.limite ? parseInt(req.query.limite) : 10;
    const productos = await Cotizacion.obtenerProductosMasCotizados(limite);

    res.json({
      mensaje: 'Productos más cotizados obtenidos exitosamente',
      productos
    });

  } catch (error) {
    console.error('Error al obtener productos más cotizados:', error);
    res.status(500).json({ 
      error: 'Error al obtener datos',
      mensaje: error.message 
    });
  }
};

module.exports = {
  crearCotizacion,
  obtenerCotizacionPorId,
  listarCotizaciones,
  actualizarEstadoCotizacion,
  eliminarCotizacion,
  obtenerEstadisticas,
  obtenerCotizacionesPorMes,
  obtenerProductosMasCotizados
};