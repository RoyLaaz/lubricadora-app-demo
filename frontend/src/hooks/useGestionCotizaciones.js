import { useMemo, useState } from 'react';
import {
  FILTROS_INICIALES, filtrarCotizaciones, montoFiltrado, resumenGeneral
} from '../utils/cotizacionesFiltros.mjs';

export default function useGestionCotizaciones(cotizaciones) {
  const [filtros, setFiltros] = useState({ ...FILTROS_INICIALES });
  const [pagina, setPagina] = useState(1);

  const cambiarFiltro = (clave, valor) => {
    setFiltros(prev => ({ ...prev, [clave]: valor }));
    setPagina(1);
  };

  const limpiar = () => {
    setFiltros({ ...FILTROS_INICIALES });
    setPagina(1);
  };

  const resumen = useMemo(() => resumenGeneral(cotizaciones), [cotizaciones]);
  const filtradas = useMemo(
    () => filtrarCotizaciones(cotizaciones, filtros), [cotizaciones, filtros]
  );
  const monto = useMemo(() => montoFiltrado(filtradas), [filtradas]);
  const paginas = Math.max(1, Math.ceil(filtradas.length / filtros.porPagina));
  const paginaActual = Math.min(Math.max(pagina, 1), paginas);
  const inicio = (paginaActual - 1) * filtros.porPagina;
  const visibles = filtradas.slice(inicio, inicio + filtros.porPagina);

  return {
    filtros, cambiarFiltro, limpiar, resumen, filtradas, monto,
    paginaActual, paginas, inicio, visibles,
    irPagina: valor => setPagina(Math.min(Math.max(valor, 1), paginas))
  };
}
