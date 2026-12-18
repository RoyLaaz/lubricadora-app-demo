import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/AdminCotizaciones.css';

const AdminCotizaciones = () => {
  const { puedeEditarAdmin } = useAuth();
  const soloLectura = !puedeEditarAdmin();

  const [cotizaciones, setCotizaciones] = useState([]);
  const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [mostrarDetalle, setMostrarDetalle] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState('');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    cargarCotizaciones();
  }, []);

  const cargarCotizaciones = async () => {
    try {
      setCargando(true);
      const response = await api.get('/cotizaciones');
      setCotizaciones(response.data.cotizaciones);
    } catch (error) {
      toast.error('Error al cargar cotizaciones');
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  const cargarDetalleCotizacion = async (id) => {
    try {
      const response = await api.get(`/cotizaciones/${id}`);
      setCotizacionSeleccionada(response.data.cotizacion);
      setMostrarDetalle(true);
    } catch (error) {
      toast.error('Error al cargar detalle');
      console.error(error);
    }
  };

  const cambiarEstado = async (id, nuevoEstado) => {
    if (soloLectura) {
      toast.info('Modo demostrativo: no se permite cambiar el estado');
      return;
    }

    try {
      await api.put(`/cotizaciones/${id}/estado`, {
        estado: nuevoEstado,
        comentario: `Estado cambiado a ${nuevoEstado}`
      });
      
      toast.success(`Estado actualizado a ${nuevoEstado.replace('_', ' ').toUpperCase()}`);
      cargarCotizaciones();
      
      if (cotizacionSeleccionada?.id === id) {
        cargarDetalleCotizacion(id);
      }
    } catch (error) {
      toast.error('Error al cambiar estado');
      console.error(error);
    }
  };

  const obtenerEstadoInfo = (estado) => {
    const estados = {
      'pendiente': {
        clase: 'estado-pendiente',
        texto: 'PENDIENTE',
        icono: '⏳',
        color: '#f59e0b'
      },
      'en_proceso': {
        clase: 'estado-proceso',
        texto: 'EN PROCESO',
        icono: '🔄',
        color: '#3b82f6'
      },
      'cotizado': {
        clase: 'estado-cotizado',
        texto: 'COTIZADO',
        icono: '✓',
        color: '#10b981'
      },
      'rechazado': {
        clase: 'estado-rechazado',
        texto: 'RECHAZADO',
        icono: '✗',
        color: '#ef4444'
      },
      'pagado': {
        clase: 'estado-pagado',
        texto: 'PAGADO',
        icono: '💰',
        color: '#16a34a'
      }

    };
    return estados[estado] || estados['pendiente'];
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-EC', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const cotizacionesFiltradas = cotizaciones.filter(cot => {
    const coincideEstado = filtroEstado === '' || cot.estado === filtroEstado;
    const coincideBusqueda = cot.nombre_cliente.toLowerCase().includes(busqueda.toLowerCase()) ||
                            cot.email_cliente.toLowerCase().includes(busqueda.toLowerCase()) ||
                            cot.id.toString().includes(busqueda);
    return coincideEstado && coincideBusqueda;
  });

  const obtenerEstadisticas = () => {
    return {
      total: cotizaciones.length,
      pendientes: cotizaciones.filter(c => c.estado === 'pendiente').length,
      en_proceso: cotizaciones.filter(c => c.estado === 'en_proceso').length,
      cotizados: cotizaciones.filter(c => c.estado === 'cotizado').length,
      rechazados: cotizaciones.filter(c => c.estado === 'rechazado').length,
      pagados: cotizaciones.filter(c => c.estado === 'pagado').length,
    };
  };

  const stats = obtenerEstadisticas();

  if (cargando) {
    return (
      <div className="admin-loading">
        <div className="loading-spinner"></div>
        <p>Cargando cotizaciones...</p>
      </div>
    );
  }

  if (mostrarDetalle && cotizacionSeleccionada) {
    const estadoInfo = obtenerEstadoInfo(cotizacionSeleccionada.estado);

    return (
      <div className="admin-cotizacion-detalle">
        <button 
          onClick={() => setMostrarDetalle(false)} 
          className="btn-volver"
        >
          ← Volver a la lista
        </button>

        <div className="detalle-card">
          <div className="detalle-header">
            <div>
              <h1>Cotización #{cotizacionSeleccionada.id}</h1>
              <p className="detalle-fecha">{formatearFecha(cotizacionSeleccionada.creado_en)}</p>
            </div>
            <div className={`estado-badge ${estadoInfo.clase}`}>
              {estadoInfo.icono} {estadoInfo.texto}
            </div>
          </div>

          {soloLectura && (
            <div className="aviso-demo">
              <strong>Modo demostrativo:</strong> Puedes consultar los
              detalles de la cotización, pero no modificar su estado.
            </div>
          )}

          <div className="detalle-acciones">
            <h3>Cambiar Estado:</h3>
            <div className="botones-estado">
              <button
                onClick={() => cambiarEstado(cotizacionSeleccionada.id, 'pendiente')}
                className="btn-estado btn-pendiente"
                disabled={soloLectura || cotizacionSeleccionada.estado === 'pagado' || cotizacionSeleccionada.estado === 'pendiente'}
              >
                ⏳ Pendiente
              </button>
              <button
                onClick={() => cambiarEstado(cotizacionSeleccionada.id, 'en_proceso')}
                className="btn-estado btn-proceso"
                disabled={soloLectura || cotizacionSeleccionada.estado === 'pagado' || cotizacionSeleccionada.estado === 'en_proceso'}
              >
                🔄 En Proceso
              </button>
              <button
                onClick={() => cambiarEstado(cotizacionSeleccionada.id, 'cotizado')}
                className="btn-estado btn-cotizado"
                disabled={soloLectura || cotizacionSeleccionada.estado === 'pagado' || cotizacionSeleccionada.estado === 'cotizado'}
              >
                ✓ Cotizado
              </button>
              <button
                onClick={() => cambiarEstado(cotizacionSeleccionada.id, 'pagado')}
                className="btn-estado btn-pagado"
                disabled={soloLectura || cotizacionSeleccionada.estado === 'pagado'}
              >
                💰 Pagado
              </button>

              <button
                onClick={() => cambiarEstado(cotizacionSeleccionada.id, 'rechazado')}
                className="btn-estado btn-rechazado"
                disabled={soloLectura || cotizacionSeleccionada.estado === 'pagado' || cotizacionSeleccionada.estado === 'rechazado'}
              >
                ✗ Rechazado
              </button>
            </div>
          </div>

          <div className="detalle-info">
            <div className="info-seccion">
              <h3>Información del Cliente</h3>
              <div className="info-grid">
                <div><strong>Nombre:</strong> {cotizacionSeleccionada.nombre_cliente}</div>
                <div><strong>Email:</strong> {cotizacionSeleccionada.email_cliente}</div>
                <div><strong>Teléfono:</strong> {cotizacionSeleccionada.telefono_cliente || 'No proporcionado'}</div>
                <div><strong>Empresa:</strong> {cotizacionSeleccionada.empresa_cliente || 'No proporcionada'}</div>
              </div>
            </div>

            {cotizacionSeleccionada.notas && (
              <div className="info-seccion">
                <h3>Notas del Cliente</h3>
                <p className="notas">{cotizacionSeleccionada.notas}</p>
              </div>
            )}

            <div className="info-seccion">
              <h3>Productos Solicitados</h3>
              <table className="productos-tabla">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Tipo</th>
                    <th>Marca</th>
                    <th>Cantidad</th>
                    <th>Precio Unit.</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {cotizacionSeleccionada.items?.map((item, index) => (
                    <tr key={index}>
                      <td>{item.producto_nombre}</td>
                      <td><span className="tipo-tag">{item.producto_tipo}</span></td>
                      <td>{item.producto_marca}</td>
                      <td className="text-center">{item.cantidad}</td>
                      <td className="text-right">${parseFloat(item.precio_unitario).toFixed(2)}</td>
                      <td className="text-right"><strong>${parseFloat(item.subtotal).toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="5" className="text-right"><strong>TOTAL:</strong></td>
                    <td className="text-right total-final">${parseFloat(cotizacionSeleccionada.total).toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-cotizaciones-container">
      <div className="admin-header">
        <div>
          <h1>Gestión de Cotizaciones</h1>
          <p>Administra y procesa las solicitudes de cotización</p>
        </div>
      </div>

      <div className="estadisticas-grid">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <div className="stat-valor">{stats.total}</div>
            <div className="stat-label">Total</div>
          </div>
        </div>
        <div className="stat-card pendiente">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <div className="stat-valor">{stats.pendientes}</div>
            <div className="stat-label">Pendientes</div>
          </div>
        </div>
        <div className="stat-card proceso">
          <div className="stat-icon">🔄</div>
          <div className="stat-info">
            <div className="stat-valor">{stats.en_proceso}</div>
            <div className="stat-label">En Proceso</div>
          </div>
        </div>
        <div className="stat-card cotizado">
          <div className="stat-icon">✓</div>
          <div className="stat-info">
            <div className="stat-valor">{stats.cotizados}</div>
            <div className="stat-label">Cotizados</div>
          </div>
        </div>
        <div className="stat-card pagado">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-valor">{stats.pagados}</div>
            <div className="stat-label">Pagados</div>
          </div>
        </div>
      </div>

      <div className="filtros-container">
        <div className="filtro-busqueda">
          <input
            type="text"
            placeholder="Buscar por nombre, email o #ID..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="input-busqueda"
          />
        </div>
        <div className="filtro-estado">
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="en_proceso">En Proceso</option>
            <option value="cotizado">Cotizados</option>
            <option value="pagado">Pagados</option>
            <option value="rechazado">Rechazados</option>
          </select>
        </div>
        <div className="info-contador">
          {cotizacionesFiltradas.length} cotizaciones
        </div>
      </div>

      <div className="cotizaciones-lista">
        {cotizacionesFiltradas.map(cotizacion => {
          const estadoInfo = obtenerEstadoInfo(cotizacion.estado);
          
          return (
            <div key={cotizacion.id} className="cotizacion-item">
              <div className="cotizacion-header">
                <div className="cotizacion-id">
                  <span className="id-label">#{cotizacion.id}</span>
                  <span className="fecha-small">{formatearFecha(cotizacion.creado_en)}</span>
                </div>
                <div className={`estado-badge ${estadoInfo.clase}`}>
                  {estadoInfo.icono} {estadoInfo.texto}
                </div>
              </div>

              <div className="cotizacion-body">
                <div className="cliente-info">
                  <div className="info-row">
                    <span className="info-icon">👤</span>
                    <span>{cotizacion.nombre_cliente}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-icon">✉️</span>
                    <span>{cotizacion.email_cliente}</span>
                  </div>
                  {cotizacion.empresa_cliente && (
                    <div className="info-row">
                      <span className="info-icon">🏢</span>
                      <span>{cotizacion.empresa_cliente}</span>
                    </div>
                  )}
                </div>

                <div className="cotizacion-total">
                  <span className="total-label">Total:</span>
                  <span className="total-valor">${parseFloat(cotizacion.total).toFixed(2)}</span>
                </div>
              </div>

              <div className="cotizacion-footer">
                <button
                  onClick={() => cargarDetalleCotizacion(cotizacion.id)}
                  className="btn btn-primary btn-small"
                >
                  {soloLectura ? 'Ver detalle' : 'Ver detalle y gestionar'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {cotizacionesFiltradas.length === 0 && (
        <div className="lista-vacia">
          <p>No se encontraron cotizaciones</p>
        </div>
      )}
    </div>
  );
};

export default AdminCotizaciones;