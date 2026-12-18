// Funciones puras: datos que ya autorizó y entregó el backend.
export const ESTADOS = [
  ['pendiente', 'Pendientes'],
  ['en_proceso', 'En proceso'],
  ['cotizado', 'Cotizadas'],
  ['pagado', 'Pagadas'],
  ['rechazado', 'Rechazadas']
];

export const FILTROS_INICIALES = {
  busqueda: '',
  estado: '',
  desde: '',
  hasta: '',
  orden: 'recientes',
  porPagina: 10
};

export function normalizar(valor) {
  return String(valor ?? '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit'
});
const formatoFecha = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', year: 'numeric', month: 'short', day: '2-digit',
  hour: '2-digit', minute: '2-digit'
});
const formatoMoneda = new Intl.NumberFormat('es-EC', {
  style: 'currency', currency: 'USD'
});

function aFecha(valor) {
  if (valor == null || valor === '') return null;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function diaEcuador(valor) {
  const fecha = aFecha(valor);
  if (!fecha) return '';
  const partes = Object.fromEntries(formatoDia.formatToParts(fecha).map(p => [p.type, p.value]));
  return partes.year + '-' + partes.month + '-' + partes.day;
}

export function fechaVisible(valor) {
  const fecha = aFecha(valor);
  return fecha ? formatoFecha.format(fecha) : 'Sin fecha';
}

function numeroTotal(valor) {
  if (valor == null || String(valor).trim() === '') return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

export function moneda(valor) {
  const total = numeroTotal(valor);
  return total === null ? '—' : formatoMoneda.format(total);
}

export function resumenGeneral(cotizaciones) {
  const resumen = Object.fromEntries(ESTADOS.map(([estado]) => [estado, 0]));
  for (const cot of cotizaciones) {
    if (Object.hasOwn(resumen, cot.estado)) resumen[cot.estado]++;
  }
  return { total: cotizaciones.length, ...resumen };
}

export function montoFiltrado(cotizaciones) {
  const montos = cotizaciones.map(cot => numeroTotal(cot.total));
  if (montos.some(monto => monto === null)) return null;
  return montos.reduce((suma, monto) => suma + Math.round(monto * 100), 0) / 100;
}

export function rangoInvalido({ desde, hasta }) {
  return Boolean(desde && hasta && desde > hasta);
}

export function filtrarCotizaciones(cotizaciones, filtros) {
  if (rangoInvalido(filtros)) return [];
  const consulta = normalizar(filtros.busqueda);
  const tokens = consulta.split(/\s+/).filter(Boolean);
  const resultado = cotizaciones.filter(cot => {
    if (filtros.estado && cot.estado !== filtros.estado) return false;

    if (filtros.desde || filtros.hasta) {
      const dia = diaEcuador(cot.creado_en);
      if (!dia) return false;
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;
    }

    const texto = normalizar([
      cot.id, '#' + cot.id, cot.nombre_cliente, cot.email_cliente,
      cot.empresa_cliente
    ].map(v => v ?? '').join(' '));
    return tokens.every(token => {
      if (/^#\d+$/.test(token)) return String(cot.id) === token.slice(1);
      return texto.includes(token);
    });
  });

  return resultado.sort((a, b) => {
    if (filtros.orden === 'mayor_total' || filtros.orden === 'menor_total') {
      const va = numeroTotal(a.total);
      const vb = numeroTotal(b.total);
      if (va === null && vb !== null) return 1;
      if (va !== null && vb === null) return -1;
      if (va !== null && vb !== null && va !== vb) {
        return filtros.orden === 'mayor_total' ? vb - va : va - vb;
      }
    }

    const fa = aFecha(a.creado_en)?.getTime() ?? null;
    const fb = aFecha(b.creado_en)?.getTime() ?? null;
    if (fa === null && fb !== null) return 1;
    if (fa !== null && fb === null) return -1;
    if (fa !== null && fb !== null && fa !== fb) {
      return filtros.orden === 'antiguas' ? fa - fb : fb - fa;
    }
    return String(b.id).localeCompare(String(a.id), 'es', { numeric: true });
  });
}
