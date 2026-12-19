import { useEffect, useState } from 'react';
import api from '../services/api.jsx';

const OPCIONES_INICIALES = {
  marcas: [],
  viscosidades: [],
  tipos: ['aceite', 'filtro', 'aditivo'],
  tipos_aceite: ['sintetico', 'mineral', 'semi-sintetico']
};

function mensajeError(error) {
  const estado = error.response?.status;
  if (estado === 429) {
    return 'Se alcanzó el límite temporal de consultas. Espera un momento y vuelve a intentar.';
  }
  if (!error.response) {
    return 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.';
  }
  return 'No se pudo cargar el catálogo. Inténtalo nuevamente.';
}

export default function useCatalogo(filtros) {
  const [productos, setProductos] = useState([]);
  const [opcionesFiltros, setOpcionesFiltros] = useState(OPCIONES_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [errorProductos, setErrorProductos] = useState('');
  const [errorOpciones, setErrorOpciones] = useState('');
  const [intento, setIntento] = useState(0);
  const [intentoOpciones, setIntentoOpciones] = useState(0);

  // Las opciones se cargan al montar el catálogo, no al escribir.
  useEffect(() => {
    const controller = new AbortController();
    let vigente = true;
    setErrorOpciones('');

    api.get('/productos/filtros', { signal: controller.signal })
      .then(({ data }) => {
        if (!vigente) return;
        if (!data?.filtros) throw new Error('Respuesta de filtros inválida');
        setOpcionesFiltros({
          ...OPCIONES_INICIALES,
          ...Object.fromEntries(
            Object.entries(data.filtros).filter(([, valor]) => Array.isArray(valor))
          )
        });
      })
      .catch(error => {
        if (!vigente || controller.signal.aborted) return;
        console.error('Error al cargar opciones de filtros:', error.response?.status ?? 'sin respuesta');
        setErrorOpciones('No se pudieron cargar algunas opciones de los filtros.');
      });

    return () => {
      vigente = false;
      controller.abort();
    };
  }, [intentoOpciones]);

  // Espera breve, cancela consultas anteriores y protege el resultado actual.
  useEffect(() => {
    const controller = new AbortController();
    let vigente = true;
    setCargando(true);
    setErrorProductos('');

    const temporizador = setTimeout(async () => {
      const params = {};
      for (const [clave, valor] of Object.entries(filtros)) {
        if (clave === 'busqueda') {
          if (valor.trim()) params[clave] = valor.trim();
        } else if (valor) {
          params[clave] = valor;
        }
      }

      try {
        const { data } = await api.get('/productos', {
          params,
          signal: controller.signal
        });
        if (!vigente) return;
        if (!Array.isArray(data?.productos)) {
          throw new Error('Respuesta de productos inválida');
        }
        setProductos(data.productos);
      } catch (error) {
        if (!vigente || controller.signal.aborted) return;
        console.error('Error al cargar productos:', error.response?.status ?? 'sin respuesta');
        setProductos([]);
        setErrorProductos(mensajeError(error));
      } finally {
        if (vigente) setCargando(false);
      }
    }, 350);

    return () => {
      vigente = false;
      clearTimeout(temporizador);
      controller.abort();
    };
  }, [filtros, intento]);

  return {
    productos, opcionesFiltros, cargando, errorProductos, errorOpciones,
    reintentar: () => setIntento(valor => valor + 1),
    reintentarOpciones: () => setIntentoOpciones(valor => valor + 1)
  };
}
