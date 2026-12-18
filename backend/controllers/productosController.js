const Producto = require('../models/Producto');

// Obtener todos los productos (con filtros)
const obtenerProductos = async (req, res) => {
  try {
    const filtros = {
      tipo: req.query.tipo,
      marca: req.query.marca,
      viscosidad: req.query.viscosidad,
      tipo_aceite: req.query.tipo_aceite,
      busqueda: req.query.busqueda,
      precio_min: req.query.precio_min,
      precio_max: req.query.precio_max,
      limite: req.query.limite ? parseInt(req.query.limite) : null,
      offset: req.query.offset ? parseInt(req.query.offset) : null
    };

    const productos = await Producto.listar(filtros);

    res.json({
      mensaje: 'Productos obtenidos exitosamente',
      cantidad: productos.length,
      productos
    });

  } catch (error) {
    console.error('Error al obtener productos:', error);
    res.status(500).json({ 
      error: 'Error al obtener productos',
      mensaje: error.message 
    });
  }
};

// Obtener producto por ID
const obtenerProductoPorId = async (req, res) => {
  try {
    const { id } = req.params;
    const producto = await Producto.obtenerPorId(id);

    if (!producto) {
      return res.status(404).json({ 
        error: 'Producto no encontrado',
        mensaje: `No existe un producto con ID ${id}` 
      });
    }

    res.json({
      mensaje: 'Producto obtenido exitosamente',
      producto
    });

  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json({ 
      error: 'Error al obtener producto',
      mensaje: error.message 
    });
  }
};

// Crear producto (solo admin)
const crearProducto = async (req, res) => {
  try {
    const datos = req.body;

    // Validaciones básicas
    if (!datos.nombre || !datos.tipo) {
      return res.status(400).json({ 
        error: 'Datos incompletos',
        mensaje: 'Nombre y tipo son requeridos' 
      });
    }

    const nuevoProducto = await Producto.crear(datos);

    res.status(201).json({
      mensaje: 'Producto creado exitosamente',
      producto: nuevoProducto
    });

  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json({ 
      error: 'Error al crear producto',
      mensaje: error.message 
    });
  }
};

// Actualizar producto (solo admin)
const actualizarProducto = async (req, res) => {
  try {
    const { id } = req.params;
    const datos = req.body;

    const productoExistente = await Producto.obtenerPorId(id);
    if (!productoExistente) {
      return res.status(404).json({ 
        error: 'Producto no encontrado',
        mensaje: `No existe un producto con ID ${id}` 
      });
    }

    const productoActualizado = await Producto.actualizar(id, datos);

    res.json({
      mensaje: 'Producto actualizado exitosamente',
      producto: productoActualizado
    });

  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json({ 
      error: 'Error al actualizar producto',
      mensaje: error.message 
    });
  }
};

// Eliminar producto (solo admin) - soft delete
const eliminarProducto = async (req, res) => {
  try {
    const { id } = req.params;

    const producto = await Producto.obtenerPorId(id);
    if (!producto) {
      return res.status(404).json({ 
        error: 'Producto no encontrado',
        mensaje: `No existe un producto con ID ${id}` 
      });
    }

    await Producto.eliminar(id);

    res.json({
      mensaje: 'Producto eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json({ 
      error: 'Error al eliminar producto',
      mensaje: error.message 
    });
  }
};

// Obtener estadísticas de productos por tipo
const obtenerEstadisticasPorTipo = async (req, res) => {
  try {
    const estadisticas = await Producto.contarPorTipo();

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

// Obtener opciones de filtros
const obtenerOpcionesFiltros = async (req, res) => {
  try {
    const marcas = await Producto.obtenerMarcas();
    const viscosidades = await Producto.obtenerViscosidades();

    res.json({
      mensaje: 'Opciones de filtros obtenidas exitosamente',
      filtros: {
        tipos: ['aceite', 'filtro', 'aditivo'],
        tipos_aceite: ['sintetico', 'mineral', 'semi-sintetico'],
        marcas,
        viscosidades
      }
    });

  } catch (error) {
    console.error('Error al obtener opciones de filtros:', error);
    res.status(500).json({ 
      error: 'Error al obtener opciones de filtros',
      mensaje: error.message 
    });
  }
};

module.exports = {
  obtenerProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerEstadisticasPorTipo,
  obtenerOpcionesFiltros
};