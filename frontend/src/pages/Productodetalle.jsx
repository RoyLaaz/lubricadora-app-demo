import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api.jsx';
import { useCarrito } from '../context/CarritoContext.jsx';
import { toast } from 'react-toastify';
import '../styles/Productodetalle.css';

const ProductoDetalle = () => {
  const { id } = useParams();
  const [producto, setProducto] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [cargando, setCargando] = useState(true);
  const { agregarItem } = useCarrito();
  const navigate = useNavigate();

  useEffect(() => {
    cargarProducto();
  }, [id]);

  const cargarProducto = async () => {
    try {
      setCargando(true);
      const response = await api.get(`/productos/${id}`);
      setProducto(response.data.producto);
    } catch (error) {
      toast.error('Error al cargar el producto');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
      navigate('/catalogo');
    } finally {
      setCargando(false);
    }
  };

  const handleAgregar = () => {
    if (cantidad < 1) {
      toast.error('La cantidad debe ser mayor a 0');
      return;
    }
    agregarItem(producto, cantidad);
    toast.success(`${producto.nombre} agregado al carrito (${cantidad} unidad${cantidad > 1 ? 'es' : ''})`);
  };

  const handleAgregarIrCarrito = () => {
    agregarItem(producto, cantidad);
    toast.success('Producto agregado al carrito');
    navigate('/carrito');
  };

  const obtenerIconoPorTipo = (tipo) => {
    const iconos = {
      aceite: '🛢️',
      filtro: '🔧',
      aditivo: '⚗️'
    };
    return iconos[tipo] || '📦';
  };

  if (cargando) {
    return (
      <div className="producto-detalle-loading">
        <div className="loading-spinner"></div>
        <p>Cargando producto...</p>
      </div>
    );
  }

  if (!producto) {
    return (
      <div className="producto-no-encontrado">
        <h2>Producto no encontrado</h2>
        <button onClick={() => navigate('/catalogo')} className="btn btn-primary">
          Volver al catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="producto-detalle-container">
      <button onClick={() => navigate('/catalogo')} className="btn-volver-catalogo">
        ← Volver al catálogo
      </button>

      <div className="producto-detalle-content">
        <div className="producto-imagen-grande">
          {producto.imagen_url ? (
            <img src={producto.imagen_url} alt={producto.nombre} />
          ) : (
            <div className="producto-icono-grande">
              {obtenerIconoPorTipo(producto.tipo)}
            </div>
          )}
          <div className="producto-tipo-tag">{producto.tipo}</div>
        </div>

        <div className="producto-informacion">
          <div className="producto-breadcrumb">
            <span>Inicio</span> / <span>Catálogo</span> / <span>{producto.tipo}</span>
          </div>

          <h1 className="producto-titulo">{producto.nombre}</h1>
          
          {producto.marca && (
            <p className="producto-marca-detalle">
              <strong>Marca:</strong> {producto.marca}
            </p>
          )}

          <div className="producto-precio-principal">
            ${parseFloat(producto.precio).toFixed(2)}
            <span className="precio-unidad">por unidad</span>
          </div>

          {producto.descripcion && (
            <div className="producto-descripcion">
              <h3>Descripción</h3>
              <p>{producto.descripcion}</p>
            </div>
          )}

          <div className="producto-especificaciones">
            <h3>Especificaciones</h3>
            <div className="especificaciones-grid">
              <div className="especificacion-item">
                <span className="especificacion-label">Tipo:</span>
                <span className="especificacion-valor">
                  {producto.tipo.charAt(0).toUpperCase() + producto.tipo.slice(1)}
                </span>
              </div>

              {producto.marca && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Marca:</span>
                  <span className="especificacion-valor">{producto.marca}</span>
                </div>
              )}

              {producto.viscosidad && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Viscosidad:</span>
                  <span className="especificacion-valor">{producto.viscosidad}</span>
                </div>
              )}

              {producto.tipo_aceite && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Tipo de aceite:</span>
                  <span className="especificacion-valor">
                    {producto.tipo_aceite.replace('_', ' ').replace('-', ' ')}
                  </span>
                </div>
              )}

              {producto.tipo_filtro && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Tipo de filtro:</span>
                  <span className="especificacion-valor">{producto.tipo_filtro}</span>
                </div>
              )}

              {producto.compatibilidad && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Compatibilidad:</span>
                  <span className="especificacion-valor">{producto.compatibilidad}</span>
                </div>
              )}

              {producto.tipo_aditivo && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Tipo de aditivo:</span>
                  <span className="especificacion-valor">{producto.tipo_aditivo}</span>
                </div>
              )}

              {producto.aplicacion && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Aplicación:</span>
                  <span className="especificacion-valor">{producto.aplicacion}</span>
                </div>
              )}

              {producto.stock !== null && producto.stock !== undefined && (
                <div className="especificacion-item">
                  <span className="especificacion-label">Disponibilidad:</span>
                  <span className={`especificacion-valor ${producto.stock > 0 ? 'en-stock' : 'sin-stock'}`}>
                    {producto.stock > 0 ? '✓ En stock' : '✗ Sin stock'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="producto-acciones-detalle">
            <div className="cantidad-selector">
              <label htmlFor="cantidad">Cantidad:</label>
              <div className="cantidad-control">
                <button 
                  onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                  className="btn-cantidad"
                >
                  −
                </button>
                <input
                  type="number"
                  id="cantidad"
                  min="1"
                  max="999"
                  value={cantidad}
                  onChange={(e) => setCantidad(Math.max(1, parseInt(e.target.value) || 1))}
                  className="cantidad-input-detalle"
                />
                <button 
                  onClick={() => setCantidad(Math.min(999, cantidad + 1))}
                  className="btn-cantidad"
                >
                  +
                </button>
              </div>
            </div>

            <div className="acciones-botones">
              <button 
                onClick={handleAgregar}
                className="btn btn-outline btn-large"
              >
                🛒 Agregar al Carrito
              </button>
              <button 
                onClick={handleAgregarIrCarrito}
                className="btn btn-primary btn-large"
              >
                Agregar y Cotizar
              </button>
            </div>
          </div>

          <div className="producto-info-adicional">
            <div className="info-item">
              <span className="info-icon">✓</span>
              <span>Productos originales y certificados</span>
            </div>
            <div className="info-item">
              <span className="info-icon">📦</span>
              <span>Entrega a domicilio disponible</span>
            </div>
            <div className="info-item">
              <span className="info-icon">💬</span>
              <span>Asesoría técnica personalizada</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductoDetalle;