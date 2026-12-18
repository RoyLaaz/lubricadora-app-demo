const express = require('express');
const router = express.Router();
const productosController = require('../controllers/productosController');
const { verificarToken, verificarAdmin } = require('../middleware/auth');

// Rutas públicas
router.get('/', productosController.obtenerProductos);
router.get('/filtros', productosController.obtenerOpcionesFiltros);
router.get('/estadisticas/tipo', productosController.obtenerEstadisticasPorTipo);
router.get('/:id', productosController.obtenerProductoPorId);

// Rutas protegidas (solo admin)
router.post('/', verificarToken, verificarAdmin, productosController.crearProducto);
router.put('/:id', verificarToken, verificarAdmin, productosController.actualizarProducto);
router.delete('/:id', verificarToken, verificarAdmin, productosController.eliminarProducto);

module.exports = router;