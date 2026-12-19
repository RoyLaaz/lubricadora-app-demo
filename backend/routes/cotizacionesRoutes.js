const express = require('express');
const router = express.Router();
const cotizacionesController = require('../controllers/cotizacionesController');
const dashboardController = require('../controllers/dashboardController');
const { verificarToken, verificarTokenOpcional, verificarAdmin, verificarPanelAdmin } = require('../middleware/auth');
const { middlewareCaptcha } = require('../utils/captcha');

// Crear cotizaciones como invitado o usuario autenticado
router.post('/', verificarTokenOpcional, middlewareCaptcha('v2'), cotizacionesController.crearCotizacion);

// Rutas protegidas para clientes y admin
router.get('/', verificarToken, cotizacionesController.listarCotizaciones);

// Dashboard comercial: acceso administrativo
router.get('/reportes/dashboard', verificarToken, verificarPanelAdmin, dashboardController.obtenerDashboard);

router.get('/:id', verificarToken, cotizacionesController.obtenerCotizacionPorId);

// Rutas solo para admin
router.put('/:id/estado', verificarToken, verificarAdmin, cotizacionesController.actualizarEstadoCotizacion);
router.delete('/:id', verificarToken, verificarAdmin, cotizacionesController.eliminarCotizacion);

// Rutas de reportes (solo admin)
router.get('/reportes/estadisticas', verificarToken, verificarPanelAdmin, cotizacionesController.obtenerEstadisticas);
router.get('/reportes/por-mes', verificarToken, verificarPanelAdmin, cotizacionesController.obtenerCotizacionesPorMes);
router.get('/reportes/productos-mas-cotizados', verificarToken, verificarPanelAdmin, cotizacionesController.obtenerProductosMasCotizados);

module.exports = router;