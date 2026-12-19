const Producto = require('../models/Producto');
const { filtrosProductos, id } = require('../utils/validacion');
const { responderError, ErrorSolicitud } = require('../utils/errores');

const obtenerProductos = async (req, res) => {
  try {
    const productos = await Producto.listar(filtrosProductos(req.query));
    return res.json({ mensaje: 'Productos obtenidos exitosamente', cantidad: productos.length, productos });
  } catch (error) {
    return responderError(res, error, 'Error al obtener productos');
  }
};

const obtenerProductoPorId = async (req, res) => {
  try {
    const producto = await Producto.obtenerPorId(id(req.params.id));
    if (!producto || producto.activo !== true) throw new ErrorSolicitud(404, 'Producto no encontrado');
    return res.json({ mensaje: 'Producto obtenido exitosamente', producto });
  } catch (error) {
    return responderError(res, error, 'Error al obtener producto');
  }
};

const crearProducto = async (req, res) => {
  try {
    const producto = await Producto.crear(req.body);
    return res.status(201).json({ mensaje: 'Producto creado exitosamente', producto });
  } catch (error) {
    return responderError(res, error, 'Error al crear producto');
  }
};

const actualizarProducto = async (req, res) => {
  try {
    const producto = await Producto.actualizar(id(req.params.id), req.body);
    if (!producto) throw new ErrorSolicitud(404, 'Producto no encontrado');
    return res.json({ mensaje: 'Producto actualizado exitosamente', producto });
  } catch (error) {
    return responderError(res, error, 'Error al actualizar producto');
  }
};

const eliminarProducto = async (req, res) => {
  try {
    const producto = await Producto.eliminar(id(req.params.id));
    if (!producto) throw new ErrorSolicitud(404, 'Producto no encontrado');
    return res.json({ mensaje: 'Producto eliminado exitosamente' });
  } catch (error) {
    return responderError(res, error, 'Error al eliminar producto');
  }
};

const obtenerEstadisticasPorTipo = async (req, res) => {
  try {
    const estadisticas = await Producto.contarPorTipo();
    return res.json({ mensaje: 'Estadísticas obtenidas exitosamente', estadisticas });
  } catch (error) {
    return responderError(res, error, 'Error al obtener estadísticas');
  }
};

const obtenerOpcionesFiltros = async (req, res) => {
  try {
    const marcas = await Producto.obtenerMarcas();
    const viscosidades = await Producto.obtenerViscosidades();
    return res.json({
      mensaje: 'Opciones de filtros obtenidas exitosamente',
      filtros: { tipos: ['aceite', 'filtro', 'aditivo'], tipos_aceite: ['sintetico', 'mineral', 'semi-sintetico'], marcas, viscosidades }
    });
  } catch (error) {
    return responderError(res, error, 'Error al obtener opciones de filtros');
  }
};

module.exports = {
  obtenerProductos, obtenerProductoPorId, crearProducto, actualizarProducto, eliminarProducto,
  obtenerEstadisticasPorTipo, obtenerOpcionesFiltros
};
