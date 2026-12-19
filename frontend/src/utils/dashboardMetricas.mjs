export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export const MESES_COMPLETOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export const ESTADOS = [
  { clave: 'pendiente', etiqueta: 'Pendientes', color: '#d97706' },
  { clave: 'en_proceso', etiqueta: 'En proceso', color: '#2563eb' },
  { clave: 'cotizado', etiqueta: 'Cotizadas', color: '#7c3aed' },
  { clave: 'pagado', etiqueta: 'Pagadas', color: '#15803d' },
  { clave: 'rechazado', etiqueta: 'Rechazadas', color: '#dc2626' }
];

const fmtMoneda = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
const fmtNumero = new Intl.NumberFormat('es-EC');
const fmtTasa = new Intl.NumberFormat('es-EC', { style: 'percent', maximumFractionDigits: 1 });

export function numero(valor) {
  const n = Number(valor ?? 0);
  return Number.isFinite(n) ? n : 0;
}
export const moneda = valor => fmtMoneda.format(numero(valor));
export const entero = valor => fmtNumero.format(numero(valor));
export const porcentaje = valor => valor === null ? '—' : fmtTasa.format(valor);

export function anioActual() {
  return Number(new Intl.DateTimeFormat('en', {
    timeZone: 'America/Guayaquil', year: 'numeric'
  }).format(new Date()));
}

export function resumenKPIs(resumen) {
  const total = numero(resumen.total_cotizaciones);
  const pagadas = numero(resumen.pagado);
  const abiertas = numero(resumen.pendiente) + numero(resumen.en_proceso) + numero(resumen.cotizado);
  return {
    total, pagadas, abiertas,
    tasaPagadas: total ? pagadas / total : null,
    importe: numero(resumen.importe_cotizado),
    importePagado: numero(resumen.importe_pagado),
    importeGestion: numero(resumen.importe_en_gestion),
    promedio: numero(resumen.promedio)
  };
}

export function completarEvolucion(filas, anio, mes) {
  const dias = mes === 0 ? 12 : new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const porIndice = new Map(filas.map(fila => [numero(fila.indice), fila]));
  return Array.from({ length: dias }, (_, i) => {
    const indice = i + 1;
    const fila = porIndice.get(indice) || {};
    return {
      etiqueta: mes === 0 ? MESES[i] : String(indice),
      cantidad: numero(fila.cantidad),
      pagadas: numero(fila.pagadas),
      importeCotizado: numero(fila.importe_cotizado),
      importePagado: numero(fila.importe_pagado)
    };
  });
}

export function aniosDisponibles(anios, seleccionado, actual = anioActual()) {
  return [...new Set([actual, seleccionado, ...anios.map(numero)])]
    .filter(n => Number.isInteger(n) && n >= 2000 && n <= 2100)
    .sort((a, b) => b - a);
}

export function dashboardValido(valor) {
  return Boolean(valor && valor.resumen && valor.inventario &&
    ['evolucion', 'ranking', 'tipos', 'alertas_stock', 'anios']
      .every(campo => Array.isArray(valor[campo])));
}
