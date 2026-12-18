import React from 'react';
import {
  ESTADOS, fechaVisible, moneda, rangoInvalido
} from '../utils/cotizacionesFiltros.mjs';
import '../styles/GestionCotizacionesPanel.css';

export default function GestionCotizacionesPanel({ gestion, onVerDetalle }) {
  const {
    filtros, cambiarFiltro, limpiar, resumen, filtradas, monto,
    paginaActual, paginas, inicio, visibles, irPagina
  } = gestion;
  const errorRango = rangoInvalido(filtros);

  const tarjetas = [
    ['', 'Total', resumen.total, 'todas'],
    ...ESTADOS.map(([estado, etiqueta]) => [estado, etiqueta, resumen[estado], estado])
  ];

  return (
    <section className="gc-panel" aria-label="Consulta de cotizaciones">
      <div className="gc-seccion">
        <h2>Resumen general</h2>
        <p>Selecciona un estado para filtrar el listado.</p>
      </div>
      <div className="gc-resumen">
        {tarjetas.map(([estado, etiqueta, cuenta, variante]) => (
          <button
            type="button"
            key={variante}
            className={'gc-kpi gc-' + variante}
            aria-pressed={filtros.estado === estado}
            onClick={() => cambiarFiltro('estado', estado)}
          >
            <span className="gc-kpi-label">{etiqueta}</span>
            <strong>{cuenta}</strong>
          </button>
        ))}
      </div>

      <div className="gc-superficie">
        <div className="gc-filtros">
          <label className="gc-busqueda">
            <span>Buscar cotización</span>
            <input
              type="search"
              placeholder="ID, cliente, correo o empresa"
              value={filtros.busqueda}
              onChange={e => cambiarFiltro('busqueda', e.target.value)}
            />
          </label>
          <label>
            <span>Estado</span>
            <select value={filtros.estado} onChange={e => cambiarFiltro('estado', e.target.value)}>
              <option value="">Todos los estados</option>
              {ESTADOS.map(([estado, etiqueta]) => (
                <option key={estado} value={estado}>{etiqueta}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Desde</span>
            <input type="date" value={filtros.desde}
              aria-invalid={errorRango}
              onChange={e => cambiarFiltro('desde', e.target.value)} />
          </label>
          <label>
            <span>Hasta</span>
            <input type="date" value={filtros.hasta}
              aria-invalid={errorRango}
              onChange={e => cambiarFiltro('hasta', e.target.value)} />
          </label>
          <label>
            <span>Ordenar por</span>
            <select value={filtros.orden} onChange={e => cambiarFiltro('orden', e.target.value)}>
              <option value="recientes">Más recientes</option>
              <option value="antiguas">Más antiguas</option>
              <option value="mayor_total">Mayor importe</option>
              <option value="menor_total">Menor importe</option>
            </select>
          </label>
          <button type="button" className="gc-btn gc-secundario" onClick={limpiar}>
            Limpiar filtros
          </button>
        </div>

        {errorRango ? (
          <p role="alert" className="gc-error">
            La fecha Desde no puede ser posterior a la fecha Hasta.
          </p>
        ) : (
          <>
            <div className="gc-resultados" aria-live="polite">
              <span><strong>{filtradas.length}</strong> de {resumen.total} cotizaciones</span>
              <span>Importe cotizado del filtro: <strong>{moneda(monto)}</strong></span>
            </div>
            {filtradas.length === 0 ? (
              <div className="gc-vacio">
                <h3>{resumen.total ? 'No hay resultados para estos filtros' : 'Todavía no hay cotizaciones'}</h3>
                {resumen.total > 0 && (
                  <button type="button" className="gc-btn gc-secundario" onClick={limpiar}>
                    Restablecer filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="gc-tabla-scroll" tabIndex={0} role="region" aria-label="Tabla de cotizaciones">
                <table className="gc-tabla">
                  <thead>
                    <tr>
                      <th scope="col">Cotización</th>
                      <th scope="col">Fecha (Ecuador)</th>
                      <th scope="col">Cliente</th>
                      <th scope="col">Empresa</th>
                      <th scope="col">Estado</th>
                      <th scope="col" className="gc-numerico">Importe</th>
                      <th scope="col">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map(cot => {
                      const etiqueta = ESTADOS.find(([estado]) => estado === cot.estado)?.[1];
                      return (
                        <tr key={cot.id}>
                          <td className="gc-id">#{cot.id}</td>
                          <td className="gc-fecha">{fechaVisible(cot.creado_en)}</td>
                          <td>
                            <strong>{cot.nombre_cliente || 'Sin nombre'}</strong>
                            <span className="gc-correo">{cot.email_cliente || 'Sin correo'}</span>
                          </td>
                          <td>{cot.empresa_cliente || '—'}</td>
                          <td>
                            <span className={'gc-estado gc-' + (etiqueta ? cot.estado : 'desconocido')}>
                              {etiqueta ? ({pendiente:'Pendiente',en_proceso:'En proceso',cotizado:'Cotizada',pagado:'Pagada',rechazado:'Rechazada'})[cot.estado] : 'Sin estado'}
                            </span>
                          </td>
                          <td className="gc-numerico gc-importe">{moneda(cot.total)}</td>
                          <td>
                            <button type="button" className="gc-btn gc-detalle"
                              onClick={() => onVerDetalle(cot.id)}
                              aria-label={'Ver detalle de cotización ' + cot.id}>
                              Ver detalle
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="gc-paginacion">
              <label className="gc-por-pagina">
                <span>Filas por página</span>
                <select value={filtros.porPagina}
                  onChange={e => cambiarFiltro('porPagina', Number(e.target.value))}>
                  {[5,10,20,50].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <span className="gc-rango" aria-live="polite">
                {filtradas.length ? (inicio + 1) + '–' + (inicio + visibles.length) + ' de ' + filtradas.length : '0 resultados'}
              </span>
              <div className="gc-navegacion">
                <button type="button" className="gc-btn gc-secundario" disabled={paginaActual === 1}
                  onClick={() => irPagina(paginaActual - 1)}>Anterior</button>
                <span>Página {paginaActual} de {paginas}</span>
                <button type="button" className="gc-btn gc-secundario" disabled={paginaActual === paginas}
                  onClick={() => irPagina(paginaActual + 1)}>Siguiente</button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
