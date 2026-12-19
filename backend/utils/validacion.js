const { ErrorSolicitud } = require('./errores');
const TIPOS = ['aceite', 'filtro', 'aditivo'];
const TIPOS_ACEITE = ['sintetico', 'mineral', 'semi-sintetico'];
const ESTADOS = ['pendiente', 'en_proceso', 'cotizado', 'pagado', 'rechazado'];
const ROLES = ['cliente', 'admin_demo', 'admin'];
const CAMPOS_PRODUCTO = [
  'nombre', 'descripcion', 'tipo', 'marca', 'precio', 'stock', 'imagen_url',
  'viscosidad', 'tipo_aceite', 'tipo_filtro', 'compatibilidad', 'tipo_aditivo', 'aplicacion'
];
const CAMPOS_PERFIL = ['nombre', 'telefono', 'empresa', 'password'];

function invalido(mensaje) { throw new ErrorSolicitud(400, mensaje); }

function objeto(valor, permitidos, { vacio = false } = {}) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) invalido('El cuerpo debe ser un objeto JSON');
  const claves = Object.keys(valor);
  if ((!vacio && claves.length === 0) || claves.some(clave => !permitidos.includes(clave))) {
    invalido('La solicitud contiene campos no permitidos o está vacía');
  }
  return valor;
}

function texto(valor, nombre, max, obligatorio = false) {
  if (valor === undefined || valor === null || valor === '') {
    if (obligatorio) invalido(nombre + ' es obligatorio');
    return null;
  }
  if (typeof valor !== 'string' || valor.includes('\u0000')) invalido(nombre + ' debe ser texto válido');
  const limpio = valor.trim();
  if (limpio.length > max || (obligatorio && limpio.length === 0)) {
    invalido(nombre + ' no cumple la longitud permitida');
  }
  return limpio || null;
}

function email(valor, nombre = 'Email') {
  const limpio = texto(valor, nombre, 150, true);
  // Un único destinatario simple: no acepta listas, comentarios ni saltos de línea.
  if (!/^[^\s@<>,;()"\\]+@[^\s@<>,;()"\\]+\.[^\s@<>,;()"\\]+$/.test(limpio)) invalido(nombre + ' no es válido');
  return limpio;
}

function clave(valor, nueva = false) {
  if (typeof valor !== 'string' || valor.length < (nueva ? 8 : 1) || Buffer.byteLength(valor, 'utf8') > 72 || valor.includes('\u0000')) {
    invalido(nueva ? 'La contraseña debe tener al menos 8 caracteres y como máximo 72 bytes UTF-8' : 'Contraseña no válida');
  }
  return valor;
}

function entero(valor, nombre, min, max) {
  if (typeof valor !== 'number' && (typeof valor !== 'string' || !/^\d+$/.test(valor))) invalido(nombre + ' debe ser un entero');
  const n = Number(valor);
  if (!Number.isSafeInteger(n) || n < min || n > max) invalido(nombre + ' fuera del rango permitido');
  return n;
}
function id(valor) { return entero(valor, 'Identificador', 1, 2147483647); }

function dinero(valor, nombre) {
  if (typeof valor !== 'string' && typeof valor !== 'number') invalido(nombre + ' debe ser un importe válido');
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(valor))) invalido(nombre + ' debe ser positivo o cero y tener hasta dos decimales');
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0 || n > 99999999.99) invalido(nombre + ' fuera del rango permitido');
  return n;
}

function opcion(valor, nombre, opciones) {
  if (!opciones.includes(valor)) invalido(nombre + ' no es válido');
  return valor;
}

function imagen(valor) {
  const ruta = texto(valor, 'Imagen', 500);
  if (!ruta) return null;
  if (/^\/(?!\/)[^\\\s]*$/.test(ruta) && !ruta.split('/').includes('..')) return ruta;
  try {
    const url = new URL(ruta);
    if (url.protocol === 'https:' && !url.username && !url.password) return ruta;
  } catch { /* se devuelve un error controlado */ }
  invalido('La imagen debe ser una ruta local o una URL HTTPS');
}

function validarProducto(datos, parcial = false) {
  objeto(datos, CAMPOS_PRODUCTO);
  const resultado = {};
  const presentes = Object.keys(datos);
  if (!parcial) {
    for (const campo of ['nombre', 'tipo', 'precio']) {
      if (!presentes.includes(campo)) invalido(campo + ' es obligatorio');
    }
  }
  const limites = { nombre: 200, descripcion: 4000, marca: 100, viscosidad: 50, tipo_filtro: 50, compatibilidad: 2000, tipo_aditivo: 50, aplicacion: 2000 };
  for (const campo of presentes) {
    const valor = datos[campo];
    if (valor === undefined) invalido('Valor no válido para ' + campo);
    if (campo === 'precio') resultado.precio = dinero(valor, 'Precio');
    else if (campo === 'stock') resultado.stock = entero(valor === '' ? 0 : valor, 'Stock', 0, 2147483647);
    else if (campo === 'tipo') resultado.tipo = opcion(valor, 'Tipo', TIPOS);
    else if (campo === 'tipo_aceite') resultado.tipo_aceite = valor === '' || valor === null ? null : opcion(valor, 'Tipo de aceite', TIPOS_ACEITE);
    else if (campo === 'imagen_url') resultado.imagen_url = imagen(valor);
    else resultado[campo] = texto(valor, campo, limites[campo], campo === 'nombre');
  }
  return resultado;
}

function validarPerfil(datos) {
  objeto(datos, CAMPOS_PERFIL);
  const resultado = {};
  for (const campo of Object.keys(datos)) {
    if (campo === 'password') resultado.password = clave(datos.password, true);
    else resultado[campo] = texto(datos[campo], campo, { nombre: 100, telefono: 20, empresa: 150 }[campo], campo === 'nombre');
  }
  return resultado;
}

function paginacion(query) {
  // Los paneles existentes paginan en el navegador. El límite protege la demo
  // de lecturas sin tope; para grandes volúmenes se necesitará paginación de servidor.
  return {
    limite: query.limite === undefined ? 500 : entero(query.limite, 'Límite', 1, 500),
    offset: query.offset === undefined ? 0 : entero(query.offset, 'Desplazamiento', 0, 100000)
  };
}
function fecha(valor, nombre) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) invalido(nombre + ' debe tener formato AAAA-MM-DD');
  const d = new Date(valor + 'T00:00:00Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== valor || valor.slice(0,4) === '0000') invalido(nombre + ' no es una fecha válida');
  return valor;
}
function filtrosProductos(query) {
  const f = paginacion(query);
  for (const campo of ['marca', 'viscosidad', 'busqueda']) if (query[campo] !== undefined) f[campo] = texto(query[campo], campo, campo === 'busqueda' ? 200 : campo === 'marca' ? 100 : 50);
  if (query.tipo !== undefined) f.tipo = opcion(query.tipo, 'Tipo', TIPOS);
  if (query.tipo_aceite !== undefined) f.tipo_aceite = opcion(query.tipo_aceite, 'Tipo de aceite', TIPOS_ACEITE);
  for (const campo of ['precio_min', 'precio_max']) if (query[campo] !== undefined) f[campo] = dinero(query[campo], campo);
  if (f.precio_min !== undefined && f.precio_max !== undefined && f.precio_min > f.precio_max) invalido('El precio mínimo supera al máximo');
  return f;
}
function filtrosCotizaciones(query) {
  const f = paginacion(query);
  if (query.estado !== undefined) f.estado = opcion(query.estado, 'Estado', ESTADOS);
  if (query.fecha_desde !== undefined) f.fecha_desde = fecha(query.fecha_desde, 'Fecha desde');
  if (query.fecha_hasta !== undefined) f.fecha_hasta = fecha(query.fecha_hasta, 'Fecha hasta');
  if (f.fecha_desde && f.fecha_hasta && f.fecha_desde > f.fecha_hasta) invalido('El intervalo de fechas no es válido');
  return f;
}

module.exports = { TIPOS, TIPOS_ACEITE, ESTADOS, ROLES, CAMPOS_PRODUCTO, CAMPOS_PERFIL,
  objeto, texto, email, clave, entero, id, dinero, opcion, validarProducto, validarPerfil,
  filtrosProductos, filtrosCotizaciones };
