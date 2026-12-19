const { correoHabilitado } = require('../config/seguridad');

// Cargar y configurar el transporte solamente cuando se habilite el correo real.
let transporter;
function transporte() {
  if (!correoHabilitado()) return null;
  if (!transporter) {
    const nodemailer = require('nodemailer');
    const port = Number(process.env.EMAIL_PORT || 587);
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 30000
    });
  }
  return transporter;
}

function escapar(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const enviarEmailCotizacion = async (email, nombre, cotizacion) => {
  const t = transporte();
  if (!t) return;
  await t.sendMail({
    from: { name: 'Lubricadora', address: process.env.EMAIL_USER },
    to: { address: email },
    subject: 'Hemos recibido tu cotización',
    text: 'Hola ' + nombre + '. N° de Cotización: ' + cotizacion.id,
    html: '<h2>Hola ' + escapar(nombre) + '</h2><p>Gracias por contactarnos.</p><p><strong>N° de Cotización:</strong> ' + escapar(cotizacion.id) + '</p><p>En breve un asesor se comunicará contigo.</p>'
  });
};

const enviarEmailNuevaCotizacionAdmin = async (cotizacion) => {
  const t = transporte();
  if (!t) return;
  await t.sendMail({
    from: { name: 'Sistema Lubricadora', address: process.env.EMAIL_USER },
    to: { address: process.env.EMAIL_ADMIN },
    subject: 'Nueva cotización recibida',
    text: 'Nueva cotización ' + cotizacion.id,
    html: '<h2>Nueva cotización</h2><p><strong>Cliente:</strong> ' + escapar(cotizacion.nombre_cliente) + '</p><p><strong>Email:</strong> ' + escapar(cotizacion.email_cliente) + '</p><p><strong>ID:</strong> ' + escapar(cotizacion.id) + '</p>'
  });
};

module.exports = { enviarEmailCotizacion, enviarEmailNuevaCotizacionAdmin };
