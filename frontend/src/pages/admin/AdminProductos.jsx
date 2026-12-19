import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext.jsx';
import '../../styles/AdminProductos.css';

const AdminProductos = () => {
  const { puedeEditarAdmin } = useAuth();
  const soloLectura = !puedeEditarAdmin();

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    tipo: 'aceite',
    marca: '',
    precio: '',
    stock: '',
    imagen_url: '',
    viscosidad: '',
    tipo_aceite: '',
    tipo_filtro: '',
    compatibilidad: '',
    tipo_aditivo: '',
    aplicacion: ''
  });

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      setCargando(true);
      const response = await api.get('/productos');
      setProductos(response.data.productos);
    } catch (error) {
      toast.error('Error al cargar productos');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
    } finally {
      setCargando(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const limpiarFormulario = () => {
    setFormData({
      nombre: '',
      descripcion: '',
      tipo: 'aceite',
      marca: '',
      precio: '',
      stock: '',
      imagen_url: '',
      viscosidad: '',
      tipo_aceite: '',
      tipo_filtro: '',
      compatibilidad: '',
      tipo_aditivo: '',
      aplicacion: ''
    });
  };

  const abrirModalNuevo = () => {
    limpiarFormulario();
    setModoEdicion(false);
    setProductoEditando(null);
    setMostrarModal(true);
  };

  const abrirModalEditar = (producto) => {
    setFormData({
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      tipo: producto.tipo || 'aceite',
      marca: producto.marca || '',
      precio: producto.precio || '',
      stock: producto.stock || '',
      imagen_url: producto.imagen_url || '',
      viscosidad: producto.viscosidad || '',
      tipo_aceite: producto.tipo_aceite || '',
      tipo_filtro: producto.tipo_filtro || '',
      compatibilidad: producto.compatibilidad || '',
      tipo_aditivo: producto.tipo_aditivo || '',
      aplicacion: producto.aplicacion || ''
    });
    setModoEdicion(true);
    setProductoEditando(producto);
    setMostrarModal(true);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    limpiarFormulario();
    setModoEdicion(false);
    setProductoEditando(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (soloLectura) {
      toast.info('Modo demostrativo: no se permite modificar productos');
      return;
    }


    if (!formData.nombre || !formData.tipo || !formData.precio) {
      toast.error('Nombre, tipo y precio son obligatorios');
      return;
    }

    try {
      if (modoEdicion && productoEditando) {
        await api.put(`/productos/${productoEditando.id}`, formData);
        toast.success('Producto actualizado exitosamente');
      } else {
        await api.post('/productos', formData);
        toast.success('Producto creado exitosamente');
      }
      
      cargarProductos();
      cerrarModal();
    } catch (error) {
      toast.error(error.response?.data?.mensaje || 'Error al guardar producto');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
    }
  };

  const handleEliminar = async (id, nombre) => {
    if (soloLectura) {
      toast.info('Modo demostrativo: no se permite eliminar productos');
      return;
    }

    if (!window.confirm(`¿Estás seguro de eliminar "${nombre}"?`)) {
      return;
    }

    try {
      await api.delete(`/productos/${id}`);
      toast.success('Producto eliminado exitosamente');
      cargarProductos();
    } catch (error) {
      toast.error('Error al eliminar producto');
      console.error('Error de solicitud', error.response?.status ?? 'sin respuesta');
    }
  };

  const productosFiltrados = productos.filter(producto => {
    const coincideBusqueda = producto.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            producto.marca?.toLowerCase().includes(busqueda.toLowerCase());
    const coincideTipo = filtroTipo === '' || producto.tipo === filtroTipo;
    return coincideBusqueda && coincideTipo;
  });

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
      <div className="admin-loading">
        <div className="loading-spinner"></div>
        <p>Cargando productos...</p>
      </div>
    );
  }

  return (
    <div className="admin-productos-container">
      <div className="admin-header">
        <div>
          <h1>Gestión de Productos</h1>
          <p>Administra el catálogo de aceites, filtros y aditivos</p>
        </div>
        <button
          onClick={abrirModalNuevo}
          className="btn btn-primary"
          disabled={soloLectura}
          title={soloLectura ? 'Modo demostrativo: solo lectura' : 'Nuevo producto'}
        >
          + Nuevo Producto
        </button>
      </div>

      <div className="admin-filtros">
        {soloLectura && (
          <div className="aviso-demo">
            <strong>Modo demostrativo:</strong> Puedes explorar el
            catálogo y el inventario, pero las modificaciones están
            deshabilitadas.
          </div>
        )}
        <div className="filtro-busqueda">
          <input
            type="text"
            placeholder="Buscar por nombre o marca..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="input-busqueda"
          />
        </div>
        <div className="filtro-tipo">
          <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
            <option value="">Todos los tipos</option>
            <option value="aceite">Aceites</option>
            <option value="filtro">Filtros</option>
            <option value="aditivo">Aditivos</option>
          </select>
        </div>
        <div className="info-contador">
          {productosFiltrados.length} productos
        </div>
      </div>

      <div className="productos-tabla-container">
        <table className="productos-tabla">
          <thead>
            <tr>
              <th>Producto</th>
              <th>Tipo</th>
              <th>Marca</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Especificaciones</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productosFiltrados.map(producto => (
              <tr key={producto.id}>
                <td>
                  <div className="producto-cell">
                    <span className="producto-icono">{obtenerIconoPorTipo(producto.tipo)}</span>
                    <span className="producto-nombre">{producto.nombre}</span>
                  </div>
                </td>
                <td>
                  <span className="tipo-badge">{producto.tipo}</span>
                </td>
                <td>{producto.marca || '-'}</td>
                <td className="precio-cell">${parseFloat(producto.precio).toFixed(2)}</td>
                <td className="stock-cell">
                  <span className={producto.stock > 10 ? 'stock-alto' : producto.stock > 0 ? 'stock-medio' : 'stock-bajo'}>
                    {producto.stock}
                  </span>
                </td>
                <td className="especificaciones-cell">
                  {producto.viscosidad && <span className="spec-badge">{producto.viscosidad}</span>}
                  {producto.tipo_aceite && <span className="spec-badge">{producto.tipo_aceite}</span>}
                  {producto.tipo_filtro && <span className="spec-badge">{producto.tipo_filtro}</span>}
                  {producto.tipo_aditivo && <span className="spec-badge">{producto.tipo_aditivo}</span>}
                </td>
                <td>
                  <div className="acciones-cell">

                    <button
                      onClick={() => abrirModalEditar(producto)}
                      className="btn-accion btn-editar"
                      disabled={soloLectura}
                      title={soloLectura ? 'Modo demostrativo' : 'Editar'}
                    >
                      ✏️
                    </button>

                    <button
                      onClick={() => handleEliminar(producto.id, producto.nombre)}
                      className="btn-accion btn-eliminar"
                      disabled={soloLectura}
                      title={soloLectura ? 'Modo demostrativo' : 'Eliminar'}
                    >
                      🗑️
                    </button>

                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {productosFiltrados.length === 0 && (
          <div className="tabla-vacia">
            <p>No se encontraron productos</p>
          </div>
        )}
      </div>

      {mostrarModal && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modoEdicion ? 'Editar Producto' : 'Nuevo Producto'}</h2>
              <button onClick={cerrarModal} className="btn-cerrar">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="producto-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>Nombre *</label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    required
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label>Tipo *</label>
                  <select
                    name="tipo"
                    value={formData.tipo}
                    onChange={handleInputChange}
                    required
                    className="form-control"
                  >
                    <option value="aceite">Aceite</option>
                    <option value="filtro">Filtro</option>
                    <option value="aditivo">Aditivo</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Marca</label>
                  <input
                    type="text"
                    name="marca"
                    value={formData.marca}
                    onChange={handleInputChange}
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label>Precio *</label>
                  <input
                    type="number"
                    step="0.01"
                    name="precio"
                    value={formData.precio}
                    onChange={handleInputChange}
                    required
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleInputChange}
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label>URL Imagen</label>
                  <input
                    type="url"
                    name="imagen_url"
                    value={formData.imagen_url}
                    onChange={handleInputChange}
                    className="form-control"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  name="descripcion"
                  value={formData.descripcion}
                  onChange={handleInputChange}
                  rows="3"
                  className="form-control"
                />
              </div>

              {formData.tipo === 'aceite' && (
                <>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Viscosidad</label>
                      <input
                        type="text"
                        name="viscosidad"
                        value={formData.viscosidad}
                        onChange={handleInputChange}
                        placeholder="Ej: 5W-30"
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label>Tipo de Aceite</label>
                      <select
                        name="tipo_aceite"
                        value={formData.tipo_aceite}
                        onChange={handleInputChange}
                        className="form-control"
                      >
                        <option value="">Seleccionar...</option>
                        <option value="sintetico">Sintético</option>
                        <option value="mineral">Mineral</option>
                        <option value="semi-sintetico">Semi-sintético</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {formData.tipo === 'filtro' && (
                <>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Tipo de Filtro</label>
                      <input
                        type="text"
                        name="tipo_filtro"
                        value={formData.tipo_filtro}
                        onChange={handleInputChange}
                        placeholder="Ej: Aceite, Aire, Combustible"
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label>Compatibilidad</label>
                      <input
                        type="text"
                        name="compatibilidad"
                        value={formData.compatibilidad}
                        onChange={handleInputChange}
                        placeholder="Ej: Universal, Toyota, etc"
                        className="form-control"
                      />
                    </div>
                  </div>
                </>
              )}

              {formData.tipo === 'aditivo' && (
                <>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Tipo de Aditivo</label>
                      <input
                        type="text"
                        name="tipo_aditivo"
                        value={formData.tipo_aditivo}
                        onChange={handleInputChange}
                        placeholder="Ej: Limpiador, Mejora combustible"
                        className="form-control"
                      />
                    </div>
                    <div className="form-group">
                      <label>Aplicación</label>
                      <input
                        type="text"
                        name="aplicacion"
                        value={formData.aplicacion}
                        onChange={handleInputChange}
                        placeholder="Ej: Motor, Sistema de aceite"
                        className="form-control"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="modal-footer">
                <button type="button" onClick={cerrarModal} className="btn btn-outline">
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={soloLectura}
                >
                  {modoEdicion ? 'Actualizar' : 'Crear'} Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductos;
