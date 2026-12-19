const Dashboard = require('../models/Dashboard');
const { registrarError } = require('../utils/errores');
const { validarPeriodo } = require('../utils/dashboardPeriodo');

const obtenerDashboard = async (req, res) => {
  const periodo = validarPeriodo(req.query);
  if (!periodo) {
    return res.status(400).json({
      error: 'Período inválido',
      mensaje: 'El año debe estar entre 2000 y 2100 y el mes entre 0 y 12.'
    });
  }

  try {
    const dashboard = await Dashboard.obtenerDashboard(periodo.anio, periodo.mes);
    return res.json({ periodo, dashboard });
  } catch (error) {
    registrarError('Error al obtener dashboard', error);
    return res.status(500).json({
      error: 'No se pudo obtener el dashboard',
      mensaje: 'Intenta nuevamente.'
    });
  }
};

module.exports = { obtenerDashboard };
