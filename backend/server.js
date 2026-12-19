const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const productosRoutes = require('./routes/productosRoutes');
const cotizacionesRoutes = require('./routes/cotizacionesRoutes');
const { protegerDemo, saltosProxy } = require('./config/seguridad');
const { registrarError } = require('./utils/errores');

const app = express();
const PORT = process.env.PORT || 5000;
const hops = saltosProxy();
app.set('trust proxy', hops === 0 ? false : hops);
app.disable('x-powered-by');

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));

app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Límite de consultas', mensaje: 'Demasiadas peticiones; intenta más tarde' }
}));

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: req => req.method !== 'POST',
  message: { error: 'Límite de intentos', mensaje: 'Demasiados intentos de inicio de sesión; intenta más tarde' }
}));

// Las rutas privadas no deben quedar en caches compartidas.
app.use(['/api/auth', '/api/cotizaciones'], (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Bloquear escritura incluso antes de leer el cuerpo.
app.use(protegerDemo);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb', parameterLimit: 100 }));

app.use('/api/auth', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/cotizaciones', cotizacionesRoutes);

app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de Lubricadora funcionando correctamente',
    version: '1.0.0',
    endpoints: { auth: '/api/auth', productos: '/api/productos', cotizaciones: '/api/cotizaciones' }
  });
});
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada', mensaje: 'La ruta solicitada no existe' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large' || err.type === 'parameters.too.many') {
    return res.status(413).json({ error: 'Solicitud demasiado grande', mensaje: 'Reduce el tamaño de la solicitud' });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Solicitud inválida', mensaje: 'El cuerpo de la solicitud no es válido' });
  registrarError('Error del servidor', err);
  return res.status(500).json({ error: 'Error del servidor', mensaje: 'Ha ocurrido un error interno' });
});

if (require.main === module) app.listen(PORT, () => console.log('Servidor Lubricadora escuchando en puerto', PORT));
module.exports = app;
