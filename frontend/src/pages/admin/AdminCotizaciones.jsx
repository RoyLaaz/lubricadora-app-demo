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
      toast.error('Error al cargar detalle');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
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
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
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
    return new Date(fecha).toLocaleString('es-EC', {
      timeZone: 'America/Guayaquil',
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

  // Vista de detalle de una cotización
  if (mostrarDetalle && cotizacionSeleccionada) {

    const estadoInfo = obtenerEstadoInfo(
      cotizacionSeleccionada.estado
    );

    const opcionesEstado = [
      {
        valor: 'pendiente',
        clase: 'btn-pendiente',
        texto: '⏳ Pendiente'
      },
      {
        valor: 'en_proceso',
        clase: 'btn-proceso',
        texto: '🔄 En proceso'
      },
      {
        valor: 'cotizado',
        clase: 'btn-cotizado',
        texto: '✓ Cotizado'
      },
      {
        valor: 'pagado',
        clase: 'btn-pagado',
        texto: '💰 Pagado'
      },
      {
        valor: 'rechazado',
        clase: 'btn-rechazado',
        texto: '✗ Rechazado'
      }
    ];

    return (
      <div className="admin-cotizacion-detalle">

        <button
          onClick={() => setMostrarDetalle(false)}
          className="btn-volver"
        >
          ← Volver a la lista
        </button>

        <div className="detalle-card">

          {/* Encabezado */}
          <div className="detalle-header">
            <div>
              <h1>
                Cotización #{cotizacionSeleccionada.id}
              </h1>

              <p className="detalle-fecha">
                {formatearFecha(
                  cotizacionSeleccionada.creado_en
                )}
              </p>
            </div>

            <div
              className={`estado-badge ${estadoInfo.clase}`}
            >
              {estadoInfo.icono} {estadoInfo.texto}
            </div>
          </div>

          {/* Control del modo demostrativo */}
          <div className="detalle-acciones">

            <h3>Cambiar estado</h3>

            {soloLectura && (
              <p style={{ marginBottom: '15px' }}>
                Modo demostrativo: las operaciones de modificación
                están deshabilitadas.
              </p>
            )}

            <div className="botones-estado">

              {opcionesEstado.map(opcion => (
                <button
                  type="button"
                  key={opcion.valor}
                  onClick={() =>
                    cambiarEstado(
                      cotizacionSeleccionada.id,
                      opcion.valor
                    )
                  }
                  className={`btn-estado ${opcion.clase}`}
                  disabled={
                    soloLectura ||
                    cotizacionSeleccionada.estado === opcion.valor
                  }
                  title={
                    soloLectura
                      ? 'Operación deshabilitada en modo demostrativo'
                      : opcion.texto
                  }
                >
                  {opcion.texto}
                </button>
              ))}

            </div>

          </div>

          <div className="detalle-info">

            {/* Información del cliente */}
            <div className="info-seccion">

              <h3>Información del cliente</h3>

              <div className="info-grid">

                <div>
                  <strong>Nombre:</strong>
                  {cotizacionSeleccionada.nombre_cliente}
                </div>

                <div>
                  <strong>Email:</strong>
                  {cotizacionSeleccionada.email_cliente}
                </div>

                <div>
                  <strong>Teléfono:</strong>
                  {cotizacionSeleccionada.telefono_cliente
                    || 'No proporcionado'}
                </div>

                <div>
                  <strong>Empresa:</strong>
                  {cotizacionSeleccionada.empresa_cliente
                    || 'No proporcionada'}
                </div>

              </div>
            </div>

            {/* Notas del cliente */}
            {cotizacionSeleccionada.notas && (
              <div className="info-seccion">

                <h3>Notas del cliente</h3>

                <p className="notas">
                  {cotizacionSeleccionada.notas}
                </p>

              </div>
            )}

            {/* Productos solicitados */}
            <div className="info-seccion">

              <h3>Productos solicitados</h3>

              <div style={{ overflowX: 'auto' }}>

                <table className="productos-tabla">

                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Tipo</th>
                      <th>Marca</th>
                      <th>Cantidad</th>
                      <th>Precio unitario</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {cotizacionSeleccionada.items?.map(
                      (item, index) => (

                      <tr key={item.id ?? index}>

                        <td>
                          {item.producto_nombre}
                        </td>

                        <td>
                          <span className="tipo-tag">
                            {item.producto_tipo}
                          </span>
                        </td>

                        <td>
                          {item.producto_marca}
                        </td>

                        <td className="text-center">
                          {item.cantidad}
                        </td>

                        <td className="text-right">
                          ${parseFloat(
                            item.precio_unitario
                          ).toFixed(2)}
                        </td>

                        <td className="text-right">
                          <strong>
                            ${parseFloat(
                              item.subtotal
                            ).toFixed(2)}
                          </strong>
                        </td>

                      </tr>
                    ))}
                  </tbody>

                  <tfoot>
                    <tr>

                      <td
                        colSpan="5"
                        className="text-right"
                      >
                        <strong>TOTAL:</strong>
                      </td>

                      <td className="text-right total-final">
                        ${parseFloat(
                          cotizacionSeleccionada.total
                        ).toFixed(2)}
                      </td>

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

  // Vista principal de gestión de cotizaciones
  return (
    <div className="admin-cotizaciones-container">

      <div className="admin-header">
        <div>
          <h1>Gestión de Cotizaciones</h1>
          <p>
            Consulta las solicitudes y su estado comercial
          </p>
        </div>
      </div>

      <GestionCotizacionesPanel
        gestion={gestion}
        onVerDetalle={cargarDetalleCotizacion}
      />

    </div>
  );
};

export default AdminCotizaciones;
