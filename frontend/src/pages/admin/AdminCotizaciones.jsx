import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext.jsx';
import GestionCotizacionesPanel from '../../components/GestionCotizacionesPanel.jsx';
import useGestionCotizaciones from '../../hooks/useGestionCotizaciones.js';
import '../../styles/AdminCotizaciones.css';

const AdminCotizaciones = () => {
  const { puedeEditarAdmin } = useAuth();
  const soloLectura = !puedeEditarAdmin();

  const [cotizaciones, setCotizaciones] = useState([]);
  const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [mostrarDetalle, setMostrarDetalle] = useState(false);

  const gestion = useGestionCotizaciones(cotizaciones);
  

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
      <div className="admin-cotizaciones-container">

        <div className="admin-header">
          <div>
            <h1>Gestión de Cotizaciones</h1>
            <p>Consulta las solicitudes y su estado comercial</p>
          </div>
        </div>

        <GestionCotizacionesPanel
          gestion={gestion}
          onVerDetalle={cargarDetalleCotizacion}
        />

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