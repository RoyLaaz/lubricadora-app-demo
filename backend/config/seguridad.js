// Configuración segura por defecto: solo el valor literal 'false' habilita escritura.
function modoDemo(env = process.env) {
  return env.DEMO_MODE !== 'false';
}
function correoHabilitado(env = process.env) {
  return !modoDemo(env) && env.EMAIL_ENABLED === 'true';
}
function rolPermitido(rol, env = process.env) {
  return modoDemo(env) ? ['cliente', 'admin_demo'].includes(rol) : ['cliente', 'admin'].includes(rol);
}
function saltosProxy(env = process.env) {
  if (env.TRUST_PROXY_HOPS === undefined || env.TRUST_PROXY_HOPS === '0') return 0;
  if (!/^[1-5]$/.test(env.TRUST_PROXY_HOPS)) throw new Error('TRUST_PROXY_HOPS debe ser un entero entre 0 y 5');
  return Number(env.TRUST_PROXY_HOPS);
}
function protegerDemo(req, res, next) {
  if (!modoDemo() || ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ||
      (req.method === 'POST' && req.path === '/api/auth/login')) return next();
  return res.status(403).json({ error: 'Modo demostrativo', mensaje: 'Esta aplicación funciona en modo de solo lectura' });
}
module.exports = { modoDemo, correoHabilitado, rolPermitido, saltosProxy, protegerDemo };
