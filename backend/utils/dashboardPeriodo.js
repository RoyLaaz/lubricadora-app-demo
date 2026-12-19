// Parámetros del dashboard. No depende de Express ni de PostgreSQL.
const ZONA = 'America/Guayaquil';

function anioActualEcuador(ahora = new Date()) {
  return Number(new Intl.DateTimeFormat('en', { timeZone: ZONA, year: 'numeric' }).format(ahora));
}

function entero(valor, defecto, min, max) {
  if (valor === undefined) return defecto;
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) return null;
  const n = Number(valor);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}

function validarPeriodo(query = {}) {
  const anio = entero(query.anio, anioActualEcuador(), 2000, 2100);
  const mes = entero(query.mes, 0, 0, 12);
  if (anio === null || mes === null) return null;
  return { anio, mes };
}

module.exports = { validarPeriodo, anioActualEcuador };
