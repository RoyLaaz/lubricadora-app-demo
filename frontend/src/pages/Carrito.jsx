import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCarrito } from '../context/CarritoContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.jsx';
import { toast } from 'react-toastify';
import ReCAPTCHA from 'react-google-recaptcha';
import '../styles/Carrito.css';

const Carrito = () => {
  const { items, actualizarCantidad, eliminarItem, vaciarCarrito, obtenerTotal } = useCarrito();
  const { usuario, modoDemo } = useAuth();
  const navigate = useNavigate();
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [formData, setFormData] = useState({
    nombre_cliente: usuario?.nombre || '',
    email_cliente: usuario?.email || '',
    telefono_cliente: usuario?.telefono || '',
    empresa_cliente: usuario?.empresa || '',
    notas: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitCotizacion = async (e) => {
    e.preventDefault();

    if (modoDemo) {
      toast.info('El envío de cotizaciones está deshabilitado en la demo');
      return;
    }
    
    if (items.length === 0) {
      toast.error('El carrito está vacío');
      return;
    }

    // Validar CAPTCHA solo si está configurado
    const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
    if (recaptchaSiteKey && !captchaToken) {
      toast.error('Por favor completa el CAPTCHA');
      return;
    }

    setEnviando(true);

    try {
      const itemsCotizacion = items.map(item => ({
        producto_id: item.producto.id,
        cantidad: item.cantidad
      }));

      await api.post('/cotizaciones', {
        ...formData,
        items: itemsCotizacion,
        captchaToken: captchaToken || 'dev-mode'
      });

      toast.success('¡Cotización enviada exitosamente! Recibirás un email de confirmación.');
      vaciarCarrito();
      
      // Redirigir después de un breve delay
      setTimeout(() => {
        navigate('/cotizaciones');
      }, 1500);
    } catch (error) {
      toast.error(error.response?.data?.mensaje || 'Error al enviar cotización');
      console.error('Error:', error.response?.status ?? 'sin respuesta');
    } finally {
      setEnviando(false);
    }
  };

  const handleCantidadChange = (productoId, nuevaCantidad) => {
    const cantidad = parseInt(nuevaCantidad);
    if (cantidad > 0 && cantidad <= 999) {
      actualizarCantidad(productoId, cantidad);
    }
  };

  const handleEliminar = (productoId, nombreProducto) => {
    eliminarItem(productoId);
    toast.info(`${nombreProducto} eliminado del carrito`);
  };

  if (items.length === 0 && !mostrarFormulario) {
    return (
      <div className="carrito-vacio">
        <div className="carrito-vacio-content">
          <div className="carrito-vacio-icon">🛒</div>
          <h2>Tu carrito está vacío</h2>
          <p>Agrega productos al carrito para solicitar una cotización</p>
          <button onClick={() => navigate('/catalogo')} className="btn btn-primary btn-large">
            Ir al Catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="carrito-container">
      {!mostrarFormulario ? (
        <>
          <div className="carrito-header">
            <h1>Carrito de Cotización</h1>
            <p>Revisa los productos y solicita tu cotización</p>
          </div>

          <div className="carrito-content">
            <div className="carrito-items">
              {items.map(item => (
                <div key={item.producto.id} className="carrito-item">
                  <div className="item-imagen">
                    {item.producto.imagen_url ? (
                      <img src={item.producto.imagen_url} alt={item.producto.nombre} />
                    ) : (
                      <div className="item-icono">
                        {item.producto.tipo === 'aceite' ? '🛢️' : 
                         item.producto.tipo === 'filtro' ? '🔧' : '⚗️'}
                      </div>
                    )}
                  </div>

                  <div className="item-info">
                    <h3>{item.producto.nombre}</h3>
                    <p className="item-marca">{item.producto.marca}</p>
                    {item.producto.viscosidad && (
                      <span className="item-badge">Viscosidad: {item.producto.viscosidad}</span>
                    )}
                    {item.producto.tipo_aceite && (
                      <span className="item-badge">{item.producto.tipo_aceite}</span>
                    )}
                  </div>

                  <div className="item-precio">
                    <p className="precio-unitario">${parseFloat(item.producto.precio).toFixed(2)}</p>
                    <p className="precio-label">c/u</p>
                  </div>

                  <div className="item-cantidad">
                    <label>Cantidad</label>
                    <input
                      type="number"
                      min="1"
                      max="999"
                      value={item.cantidad}
                      onChange={(e) => handleCantidadChange(item.producto.id, e.target.value)}
                      className="cantidad-input"
                    />
                  </div>

                  <div className="item-subtotal">
                    <p className="subtotal-label">Subtotal</p>
                    <p className="subtotal-precio">
                      ${(item.producto.precio * item.cantidad).toFixed(2)}
                    </p>
                  </div>

                  <div className="item-acciones">
                    <button 
                      onClick={() => handleEliminar(item.producto.id, item.producto.nombre)}
                      className="btn-eliminar"
                      title="Eliminar del carrito"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="carrito-resumen">
              <div className="resumen-card">
                <h3>Resumen de Cotización</h3>
                
                <div className="resumen-detalle">
                  <div className="resumen-linea">
                    <span>Productos ({items.length})</span>
                    <span>{items.reduce((total, item) => total + item.cantidad, 0)} unidades</span>
                  </div>
                  <div className="resumen-linea total">
                    <span>Total Estimado</span>
                    <span className="total-precio">${obtenerTotal().toFixed(2)}</span>
                  </div>
                </div>

                <div className="resumen-nota">
                  <p>💡 Este es un precio estimado. Recibirás la cotización oficial por correo electrónico.</p>
                </div>

                <button
                  onClick={() => setMostrarFormulario(true)}
                  className="btn btn-primary btn-block btn-large"
                  disabled={modoDemo}
                >
                  {modoDemo
                    ? 'Cotizaciones deshabilitadas en la demo'
                    : 'Solicitar Cotización'}
                </button>

                {modoDemo && (
                  <div className="aviso-demo">
                    Estás explorando una versión demostrativa.
                    No se enviarán cotizaciones ni datos personales.
                  </div>
                )}

                <button 
                  onClick={() => navigate('/catalogo')} 
                  className="btn btn-outline btn-block"
                >
                  Seguir Comprando
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="cotizacion-form-container">
          <button 
            onClick={() => setMostrarFormulario(false)} 
            className="btn-volver"
          >
            ← Volver al carrito
          </button>

          <div className="form-card">
            <h2>Datos para Cotización</h2>
            <p className="form-subtitle">Completa tus datos para recibir la cotización</p>

            <form onSubmit={handleSubmitCotizacion}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="nombre_cliente">
                    Nombre Completo <span className="requerido">*</span>
                  </label>
                  <input
                    type="text"
                    id="nombre_cliente"
                    name="nombre_cliente"
                    value={formData.nombre_cliente}
                    onChange={handleInputChange}
                    className="form-control"
                    required
                    placeholder="Ej: Juan Pérez"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email_cliente">
                    Email <span className="requerido">*</span>
                  </label>
                  <input
                    type="email"
                    id="email_cliente"
                    name="email_cliente"
                    value={formData.email_cliente}
                    onChange={handleInputChange}
                    className="form-control"
                    required
                    placeholder="tu@email.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="telefono_cliente">Teléfono</label>
                  <input
                    type="tel"
                    id="telefono_cliente"
                    name="telefono_cliente"
                    value={formData.telefono_cliente}
                    onChange={handleInputChange}
                    className="form-control"
                    placeholder="Ej: 0999123456"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="empresa_cliente">Empresa</label>
                  <input
                    type="text"
                    id="empresa_cliente"
                    name="empresa_cliente"
                    value={formData.empresa_cliente}
                    onChange={handleInputChange}
                    className="form-control"
                    placeholder="Nombre de tu empresa"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="notas">Notas adicionales</label>
                <textarea
                  id="notas"
                  name="notas"
                  value={formData.notas}
                  onChange={handleInputChange}
                  className="form-control"
                  rows="4"
                  placeholder="Incluye cualquier información adicional sobre tu cotización..."
                />
              </div>

              {/* CAPTCHA - Solo se muestra si está configurado */}
              {import.meta.env.VITE_RECAPTCHA_SITE_KEY && (
                <div className="form-group captcha-group">
                  <ReCAPTCHA
                    sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                    onChange={setCaptchaToken}
                    onExpired={() => setCaptchaToken(null)}
                  />
                </div>
              )}

              <div className="form-resumen">
                <h4>Resumen del pedido</h4>
                <p>{items.length} producto(s) - Total: <strong>${obtenerTotal().toFixed(2)}</strong></p>
              </div>

              <div className="form-acciones">
                <button 
                  type="submit" 
                  className="btn btn-primary btn-large"
                  disabled={enviando}
                >
                  {enviando ? 'Enviando...' : 'Enviar Cotización'}
                </button>
                <button 
                  type="button" 
                  onClick={() => setMostrarFormulario(false)} 
                  className="btn btn-outline"
                  disabled={enviando}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Carrito;