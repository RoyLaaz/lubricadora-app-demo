import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.jsx';
import { toast } from 'react-toastify';
import '../styles/Cotizaciones.css';

const Cotizaciones = () => {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cotizacionSeleccionada, setCotizacionSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [mostrarDetalle, setMostrarDetalle] = useState(false);
  const { esAdmin } = useAuth();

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
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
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
      toast.error('Error al cargar detalle de cotización');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
    }
  };

  const obtenerEstadoInfo = (estado) => {
    const estadosInfo = {
      'pendiente': {
        clase: 'badge-pendiente',
        texto: 'PENDIENTE',
        descripcion: 'Tu cotización está en proceso de revisión',
        icono: '⏳'
      },
      'en_proceso': {
        clase: 'badge-en-proceso',
        texto: 'EN PROCESO',
        descripcion: 'Estamos preparando tu cotización',
        icono: '🔄'
      },
      'cotizado': {
        clase: 'badge-cotizado',
        texto: 'COTIZADO',
        descripcion: 'Tu cotización está lista',
        icono: '✓'
      },
      'rechazado': {
        clase: 'badge-rechazado',
        texto: 'RECHAZADO',
        descripcion: 'No pudimos procesar esta cotización',
        icono: '✗'
      },
      'pagado': {
        clase: 'badge-pagado',
        texto: 'PAGADO',
        descripcion: 'La cotización ha sido pagada y procesada correctamente',
        icono: '💰'
      }

    };
    return estadosInfo[estado] || estadosInfo['pendiente'];
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-EC', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (cargando) {
    return (
      <div className="cotizaciones-loading">
        <div className="loading-spinner"></div>
        <p>Cargando cotizaciones...</p>
      </div>
    );
  }

  if (mostrarDetalle && cotizacionSeleccionada) {
    const estadoInfo = obtenerEstadoInfo(cotizacionSeleccionada.estado);

    return (
      <div className="cotizacion-detalle-container">
        <button 
          onClick={() => setMostrarDetalle(false)} 
          className="btn-volver"
        >
          ← Volver a mis cotizaciones
        </button>

        <div className="cotizacion-detalle-card">
          <div className="detalle-header">
            <div>
              <h1>Cotización #{cotizacionSeleccionada.id}</h1>
              <p className="detalle-fecha">{formatearFecha(cotizacionSeleccionada.creado_en)}</p>
            </div>
            <div className={`badge ${estadoInfo.clase}`}>
              {estadoInfo.icono} {estadoInfo.texto}
            </div>
          </div>

          <div className="detalle-estado-info">
            <p>{estadoInfo.descripcion}</p>
          </div>

          <div className="detalle-informacion">
            <div className="info-seccion">
              <h3>Información del Cliente</h3>
              <div className="info-grid">
                <div className="info-campo">
                  <span className="info-label">Nombre:</span>
                  <span>{cotizacionSeleccionada.nombre_cliente}</span>
                </div>
                <div className="info-campo">
                  <span className="info-label">Email:</span>
                  <span>{cotizacionSeleccionada.email_cliente}</span>
                </div>
                <div className="info-campo">
                  <span className="info-label">Teléfono:</span>
                  <span>{cotizacionSeleccionada.telefono_cliente || 'No proporcionado'}</span>
                </div>
                <div className="info-campo">
                  <span className="info-label">Empresa:</span>
                  <span>{cotizacionSeleccionada.empresa_cliente || 'No proporcionada'}</span>
                </div>
              </div>
            </div>

            {cotizacionSeleccionada.notas && (
              <div className="info-seccion">
                <h3>Notas</h3>
                <p className="notas-texto">{cotizacionSeleccionada.notas}</p>
              </div>
            )}

            <div className="info-seccion">
              <h3>Productos Cotizados</h3>
              <div className="productos-tabla">
                <table>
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
                        <td>
                          <span className="tipo-badge">{item.producto_tipo}</span>
                        </td>
                        <td>{item.producto_marca}</td>
                        <td className="cantidad-cell">{item.cantidad}</td>
                        <td className="precio-cell">${parseFloat(item.precio_unitario).toFixed(2)}</td>
                        <td className="precio-cell"><strong>${parseFloat(item.subtotal).toFixed(2)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan="5" className="total-label">Total:</td>
                      <td className="total-precio">${parseFloat(cotizacionSeleccionada.total).toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cotizaciones-container">
      <div className="cotizaciones-header">
        <h1>Mis Cotizaciones</h1>
        <p>Revisa el estado de tus solicitudes de cotización</p>
      </div>

      {cotizaciones.length === 0 ? (
        <div className="cotizaciones-vacio">
          <div className="vacio-icon">📋</div>
          <h2>No tienes cotizaciones todavía</h2>
          <p>Agrega productos al carrito y solicita tu primera cotización</p>
          <button onClick={() => window.location.href = '/catalogo'} className="btn btn-primary">
            Ir al Catálogo
          </button>
        </div>
      ) : (
        <div className="cotizaciones-grid">
          {cotizaciones.map(cotizacion => {
            const estadoInfo = obtenerEstadoInfo(cotizacion.estado);
            
            return (
              <div key={cotizacion.id} className="cotizacion-card">
                <div className="card-header">
                  <div>
                    <h3>Cotización #{cotizacion.id}</h3>
                    <p className="card-fecha">{formatearFecha(cotizacion.creado_en)}</p>
                  </div>
                  <div className={`badge ${estadoInfo.clase}`}>
                    {estadoInfo.icono} {estadoInfo.texto}
                  </div>
                </div>

                <div className="card-body">
                  <div className="card-info">
                    <div className="info-item">
                      <span className="info-icon">👤</span>
                      <span>{cotizacion.nombre_cliente}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">✉️</span>
                      <span>{cotizacion.email_cliente}</span>
                    </div>
                    {cotizacion.empresa_cliente && (
                      <div className="info-item">
                        <span className="info-icon">🏢</span>
                        <span>{cotizacion.empresa_cliente}</span>
                      </div>
                    )}
                  </div>

                  <div className="card-total">
                    <span>Total:</span>
                    <span className="total">${parseFloat(cotizacion.total).toFixed(2)}</span>
                  </div>
                </div>

                <div className="card-footer">
                  <button 
                    onClick={() => cargarDetalleCotizacion(cotizacion.id)}
                    className="btn btn-outline"
                  >
                    Ver Detalle
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Cotizaciones;