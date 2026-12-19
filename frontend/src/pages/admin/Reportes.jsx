import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, LineElement, PointElement
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import api from '../../services/api.jsx';
import {
  ESTADOS, MESES_COMPLETOS, anioActual, aniosDisponibles,
  completarEvolucion, dashboardValido, entero, moneda, numero,
  porcentaje, resumenKPIs
} from '../../utils/dashboardMetricas.mjs';
import '../../styles/Reportes.css';

ChartJS.register(
  ArcElement, Tooltip, Legend, CategoryScale, LinearScale,
  BarElement, LineElement, PointElement
);

const COLORES_TIPO = { aceite: '#554bc3', filtro: '#0284c7', aditivo: '#d97706' };
const ETIQUETAS_TIPO = { aceite: 'Aceites', filtro: 'Filtros', aditivo: 'Aditivos' };

const base = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, usePointStyle: true, padding: 15 } } }
};

function opcionesSeries(esImporte = false) {
  return {
    ...base,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { grid: { display: false }, ticks: { autoSkip: true, maxTicksLimit: 16 } },
      y: { beginAtZero: true, grid: { color: '#e8edf4' },
        ticks: esImporte ? { callback: moneda } : { precision: 0 } }
    },
    plugins: {
      ...base.plugins,
      tooltip: { callbacks: { label: ctx => ctx.dataset.label + ': ' +
        (esImporte ? moneda(ctx.parsed.y) : entero(ctx.parsed.y)) } }
    }
  };
}

function Indicador({ etiqueta, valor, nota, color = 'indigo' }) {
  return (
    <article className={'dash-kpi dash-acento-' + color}>
      <span className="dash-kpi-label">{etiqueta}</span>
      <strong className="dash-kpi-valor">{valor}</strong>
      <span className="dash-kpi-nota">{nota}</span>
    </article>
  );
}

function Grafico({ titulo, descripcion, children, clase = '' }) {
  return (
    <section className={'dash-tarjeta ' + clase}>
      <div className="dash-tarjeta-header">
        <h3>{titulo}</h3>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {children}
    </section>
  );
}

function SinDatos({ texto = 'No hay datos para el período seleccionado.' }) {
  return <div className="dash-vacio">{texto}</div>;
}

export default function Reportes() {
  const [anio, setAnio] = useState(anioActual);
  const [mes, setMes] = useState(0);
  const [datos, setDatos] = useState(null);
  const [anios, setAnios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let vigente = true;
    setCargando(true);
    setErrorCarga('');
    setDatos(null);

    api.get('/cotizaciones/reportes/dashboard', {
      params: { anio, mes },
      signal: controller.signal
    }).then(({ data }) => {
      if (!vigente) return;
      if (!dashboardValido(data?.dashboard)) throw new Error('Respuesta del dashboard inválida');
      setDatos(data.dashboard);
      setAnios(data.dashboard.anios);
    }).catch(error => {
      if (!vigente || controller.signal.aborted) return;
      console.error('Error al cargar dashboard:', error.response?.status ?? 'sin respuesta');
      const status = error.response?.status;
      setErrorCarga(
        status === 403 ? 'Tu cuenta no tiene permiso para consultar el dashboard.' :
        status === 404 ? 'El servicio de dashboard no está disponible. Comprueba el despliegue del backend.' :
        status === 429 ? 'Se alcanzó el límite de consultas. Espera antes de reintentar.' :
        'No se pudieron recuperar los indicadores. Inténtalo nuevamente.'
      );
    }).finally(() => {
      if (vigente) setCargando(false);
    });

    return () => {
      vigente = false;
      controller.abort();
    };
  }, [anio, mes, intento]);

  const periodo = mes === 0 ? String(anio) : MESES_COMPLETOS[mes - 1] + ' ' + anio;

  return (
    <div className="dash-container">
      <header className="dash-header">
        <div>
          <h1>Dashboard comercial</h1>
          <p>Seguimiento de cotizaciones, demanda e inventario</p>
        </div>
        <div className="dash-filtros">
          <label>
            <span>Año</span>
            <select value={anio} onChange={e => setAnio(Number(e.target.value))}>
              {aniosDisponibles(anios, anio).map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label>
            <span>Mes de creación</span>
            <select value={mes} onChange={e => setMes(Number(e.target.value))}>
              <option value={0}>Todo el año</option>
              {MESES_COMPLETOS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <button type="button" className="dash-btn" disabled={cargando}
            onClick={() => setIntento(i => i + 1)}>Actualizar</button>
        </div>
      </header>

      {cargando ? (
        <div className="dash-cargando" role="status">
          <div className="dash-spinner" />
          <p>Cargando indicadores de {periodo}…</p>
        </div>
      ) : errorCarga ? (
        <div className="dash-error" role="alert">
          <h2>No se pudo cargar el dashboard</h2>
          <p>{errorCarga}</p>
          <button type="button" className="dash-btn" onClick={() => setIntento(i => i + 1)}>Reintentar</button>
        </div>
      ) : datos ? (
        <Contenido datos={datos} anio={anio} mes={mes} periodo={periodo} />
      ) : null}
    </div>
  );
}

function Contenido({ datos, anio, mes, periodo }) {
  const kpis = resumenKPIs(datos.resumen);
  const inv = datos.inventario;
  const evolucion = completarEvolucion(datos.evolucion, anio, mes);
  const labels = evolucion.map(p => p.etiqueta);
  const distribucion = ESTADOS.map(e => ({ ...e, cantidad: numero(datos.resumen[e.clave]) }));
  const ranking = datos.ranking;
  const hayTipos = datos.tipos.some(t => numero(t.cantidad) > 0);
  const hayAlertas = numero(inv.agotados) + numero(inv.stock_bajo);

  const volumen = {
    labels,
    datasets: [
      { label: 'Creadas', data: evolucion.map(p => p.cantidad), backgroundColor: '#c7d2fe', borderRadius: 5, maxBarThickness: 35 },
      { label: 'Actualmente pagadas', data: evolucion.map(p => p.pagadas), backgroundColor: '#15803d', borderRadius: 5, maxBarThickness: 35 }
    ]
  };

  const importes = {
    labels,
    datasets: [
      { label: 'Importe cotizado', data: evolucion.map(p => p.importeCotizado), borderColor: '#554bc3', backgroundColor: '#554bc3', pointRadius: 2, tension: 0.22 },
      { label: 'Importe actualmente pagado', data: evolucion.map(p => p.importePagado), borderColor: '#15803d', backgroundColor: '#15803d', pointRadius: 2, tension: 0.22 }
    ]
  };

  const estados = {
    labels: distribucion.map(e => e.etiqueta),
    datasets: [{ data: distribucion.map(e => e.cantidad), backgroundColor: distribucion.map(e => e.color),
      borderColor: '#fff', borderWidth: 3, hoverOffset: 4 }]
  };

  const datosRanking = {
    labels: ranking.map(p => p.nombre),
    datasets: [{ label: 'Unidades solicitadas', data: ranking.map(p => numero(p.unidades)),
      backgroundColor: ranking.map((_, i) => i === 0 ? '#554bc3' : '#a5b4fc'), borderRadius: 6, maxBarThickness: 24 }]
  };

  const categorias = {
    labels: datos.tipos.map(t => ETIQUETAS_TIPO[t.tipo] || t.tipo),
    datasets: [{ data: datos.tipos.map(t => numero(t.cantidad)), backgroundColor: datos.tipos.map(t => COLORES_TIPO[t.tipo] || '#64748b'),
      borderColor: '#fff', borderWidth: 3 }]
  };

  const opcionesRanking = {
    ...base,
    indexAxis: 'y',

    layout: {
      padding: {
        left: 8,
        right: 8
      }
    },

    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: ctx =>
            entero(ctx.parsed.x) + ' unidades'
        }
      }
    },

    scales: {
      x: {
        beginAtZero: true,
        ticks: {
          precision: 0
        },
        grid: {
          color: '#e8edf4'
        }
      },

      y: {
        grid: {
          display: false
        },

        ticks: {
          autoSkip: false,
          padding: 6,

          font: {
            size: 11,
            lineHeight: 1.15
          },

          callback: function(valor) {
            const nombre = this
              .getLabelForValue(valor)
              .replace(/^Aceite Motor\s+/i, 'Aceite ');

            const palabras = nombre.split(' ');
            const lineas = [];
            let linea = '';

            palabras.forEach(palabra => {
              const candidata = linea
                ? linea + ' ' + palabra
                : palabra;

              if (candidata.length > 16 && linea) {
                lineas.push(linea);
                linea = palabra;
              } else {
                linea = candidata;
              }
            });

            if (linea) {
              lineas.push(linea);
            }

            return lineas;
          }
        }
      }
    }
  };

  return (
    <>
      <div className="dash-seccion-titulo">
        <h2>Rendimiento comercial</h2>
        <span className="dash-periodo">{periodo} · Ecuador continental</span>
      </div>
      <div className="dash-kpis">
        <Indicador etiqueta="Cotizaciones" valor={entero(kpis.total)} nota="Solicitudes creadas en el período" />
        <Indicador etiqueta="Importe cotizado" valor={moneda(kpis.importe)} nota="Todos los estados" />
        <Indicador etiqueta="Importe pagado" valor={moneda(kpis.importePagado)} nota={entero(kpis.pagadas) + ' cotizaciones actualmente pagadas'} color="verde" />
        <Indicador etiqueta="Tasa de pagadas" valor={porcentaje(kpis.tasaPagadas)} nota="Pagadas / total creado" color="verde" />
        <Indicador etiqueta="Promedio por cotización" valor={kpis.total ? moneda(kpis.promedio) : '—'} nota="Importe promedio de solicitudes" />
        <Indicador etiqueta="En gestión" valor={entero(kpis.abiertas)} nota={moneda(kpis.importeGestion) + ' pendientes de cierre'} color="ambar" />
      </div>
      <p className="dash-nota-metrica">El período corresponde a la fecha de creación. “Pagadas” representa el estado actual de cada solicitud, no cobros registrados en ese mes.</p>

      <div className="dash-grid">
        <Grafico titulo="Evolución de solicitudes" descripcion={mes === 0 ? 'Distribución mensual de las cotizaciones creadas.' : 'Distribución diaria de las cotizaciones creadas.'} clase="dash-doble">
          {kpis.total ? <div className="dash-chart dash-chart-ancho"><Bar data={volumen} options={opcionesSeries()} role="img" aria-label="Solicitudes creadas y actualmente pagadas por período" /></div> : <SinDatos />}
        </Grafico>
        <Grafico titulo="Estados de cotización" descripcion="Estado actual de las solicitudes del período.">
          {kpis.total ? (
            <>
              <div className="dash-donut-wrap">
                <Doughnut data={estados} options={{ ...base, cutout: '72%', plugins: { legend: { display: false } } }} role="img" aria-label="Distribución de estados" />
                <div className="dash-donut-centro"><strong>{entero(kpis.total)}</strong><span>cotizaciones</span></div>
              </div>
              <div className="dash-leyenda">
                {distribucion.map(e => <div key={e.clave}><span className="dash-dot" style={{ background: e.color }} /><span>{e.etiqueta}</span><strong>{entero(e.cantidad)}</strong></div>)}
              </div>
            </>
          ) : <SinDatos />}
        </Grafico>
        <Grafico titulo="Evolución de importes" descripcion="Importe de solicitudes creadas y de las que actualmente figuran pagadas." clase="dash-completa">
          {kpis.total ? <div className="dash-chart dash-chart-ancho"><Line data={importes} options={opcionesSeries(true)} role="img" aria-label="Importes cotizados y pagados por período de creación" /></div> : <SinDatos />}
        </Grafico>
        <Grafico titulo="Productos más solicitados" descripcion="Las diez referencias con más unidades solicitadas, incluidos todos los estados." clase="dash-ranking">
          {ranking.length ? <div className="dash-chart dash-chart-ranking"><Bar data={datosRanking} options={opcionesRanking} role="img" aria-label="Ranking de productos por unidades solicitadas" /></div> : <SinDatos />}
        </Grafico>
        <Grafico titulo="Detalle del ranking" descripcion="Cotizaciones distintas y unidades solicitadas." clase="dash-ranking-detalle">
          {ranking.length ? (
            <div className="dash-table-scroll">
              <table className="dash-tabla">
                <thead><tr><th scope="col">Producto</th><th scope="col">Marca</th><th scope="col" className="dash-num">Cotizaciones</th><th scope="col" className="dash-num">Unidades</th></tr></thead>
                <tbody>{ranking.map(p => <tr key={p.id}><td>{p.nombre}</td><td>{p.marca || '—'}</td><td className="dash-num">{entero(p.cotizaciones)}</td><td className="dash-num dash-fuerte">{entero(p.unidades)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <SinDatos />}
        </Grafico>
      </div>

      <div className="dash-seccion-titulo dash-inventario-titulo">
        <div><h2>Inventario actual</h2><p>No cambia con el filtro de período comercial.</p></div>
        <Link className="dash-link" to="/admin/productos">Ver gestión de productos →</Link>
      </div>
      <div className="dash-kpis dash-kpis-inventario">
        <Indicador etiqueta="Productos activos" valor={entero(inv.productos_activos)} nota="Referencias disponibles en catálogo" />
        <Indicador etiqueta="Unidades en stock" valor={entero(inv.unidades_stock)} nota="Existencias actuales" />
        <Indicador etiqueta="Stock bajo" valor={entero(inv.stock_bajo)} nota="Entre 1 y 10 unidades" color="ambar" />
        <Indicador etiqueta="Agotados" valor={entero(inv.agotados)} nota="Cero unidades" color="rojo" />
      </div>
      <div className="dash-grid dash-grid-inv">
        <Grafico titulo="Catálogo por categoría" descripcion="Número de productos activos.">
          {hayTipos ? (
            <>
              <div className="dash-chart dash-chart-categorias"><Doughnut data={categorias} options={{ ...base, cutout: '65%' }} role="img" aria-label="Productos activos por categoría" /></div>
              <div className="dash-leyenda">
                {datos.tipos.map(t => <div key={t.tipo}><span className="dash-dot" style={{ background: COLORES_TIPO[t.tipo] || '#64748b' }} /><span>{ETIQUETAS_TIPO[t.tipo] || t.tipo}</span><strong>{entero(t.cantidad)}</strong></div>)}
              </div>
            </>
          ) : <SinDatos texto="No hay productos activos." />}
        </Grafico>
        <Grafico titulo="Alertas de existencias" descripcion={'Umbral referencial: 10 unidades o menos. ' + entero(hayAlertas) + ' referencias en alerta.'}>
          {datos.alertas_stock.length ? (
            <>
              <div className="dash-table-scroll">
                <table className="dash-tabla">
                  <thead><tr><th scope="col">Producto</th><th scope="col" className="dash-num">Stock</th><th scope="col">Situación</th></tr></thead>
                  <tbody>{datos.alertas_stock.map(p => <tr key={p.id}><td>{p.nombre}<span className="dash-marca">{p.marca || '—'}</span></td><td className="dash-num dash-fuerte">{entero(p.stock)}</td><td><span className={'dash-etiqueta ' + (numero(p.stock) === 0 ? 'dash-etiqueta-roja' : 'dash-etiqueta-ambar')}>{numero(p.stock) === 0 ? 'Agotado' : 'Stock bajo'}</span></td></tr>)}</tbody>
                </table>
              </div>
              <p className="dash-tabla-nota">Mostrando {datos.alertas_stock.length} de {entero(hayAlertas)} alertas.</p>
            </>
          ) : <SinDatos texto="No hay productos activos con stock igual o inferior a 10 unidades." />}
        </Grafico>
      </div>
    </>
  );
}
