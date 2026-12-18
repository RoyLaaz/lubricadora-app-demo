
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCarrito } from '../context/CarritoContext.jsx';
import { toast } from 'react-toastify';
import useCatalogo from '../hooks/useCatalogo.js';
import '../styles/Catalogo.css';

const Catalogo = () => {
  const [filtros, setFiltros] = useState({
    tipo: '',
    marca: '',
    viscosidad: '',
    tipo_aceite: '',
    busqueda: ''
  });

  const {
    productos,
    opcionesFiltros,
    cargando,
    errorProductos,
    errorOpciones,
    reintentar,
    reintentarOpciones
  } = useCatalogo(filtros);

  const { agregarItem } = useCarrito();

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;

    setFiltros(prev => ({
      ...prev,
      [name]: value,
      ...(name === 'tipo' && value !== 'aceite'
        ? {
            viscosidad: '',
            tipo_aceite: ''
          }
        : {})
    }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      tipo: '',
      marca: '',
      viscosidad: '',
      tipo_aceite: '',
      busqueda: ''
    });
  };

  const handleAgregarCarrito = (producto) => {
    agregarItem(producto, 1);
    toast.success(`${producto.nombre} agregado al carrito`);
  };

  const obtenerImagenPorTipo = (tipo) => {
    const imagenes = {
      aceite: '🛢️',
      filtro: '🔧',
      aditivo: '⚗️'
    };

    return imagenes[tipo] || '📦';
  };

  return (
    <div className="catalogo-container">
      <div className="catalogo-header">
        <h1>Catálogo de Productos</h1>
        <p>Encuentra los mejores productos para tu vehículo</p>

        <p className="catalogo-nota-demo">
          Imágenes referenciales generadas para la demostración;
          no representan empaques oficiales de las marcas.
        </p>
      </div>

      <div className="catalogo-content">
        <aside className="filtros-sidebar">
          <div className="filtros-header">
            <h2>Filtros</h2>

            <button
              type="button"
              onClick={limpiarFiltros}
              className="btn-limpiar"
            >
              Limpiar
            </button>
          </div>

          {errorOpciones && (
            <div className="error-filtros" role="alert">
              <p>{errorOpciones}</p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={reintentarOpciones}
              >
                Reintentar filtros
              </button>
            </div>
          )}

          <div className="filtro-grupo">
            <label>Buscar</label>

            <input
              type="text"
              name="busqueda"
              value={filtros.busqueda}
              onChange={handleFiltroChange}
              placeholder="Buscar producto..."
              className="input-busqueda"
            />
          </div>

          <div className="filtro-grupo">
            <label>Tipo de Producto</label>

            <select
              name="tipo"
              value={filtros.tipo}
              onChange={handleFiltroChange}
            >
              <option value="">Todos</option>

              {opcionesFiltros.tipos.map(tipo => (
                <option key={tipo} value={tipo}>
                  {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {filtros.tipo === 'aceite' && (
            <>
              <div className="filtro-grupo">
                <label>Tipo de Aceite</label>

                <select
                  name="tipo_aceite"
                  value={filtros.tipo_aceite}
                  onChange={handleFiltroChange}
                >
                  <option value="">Todos</option>

                  {opcionesFiltros.tipos_aceite.map(tipo => (
                    <option key={tipo} value={tipo}>
                      {tipo.charAt(0).toUpperCase() +
                        tipo.slice(1).replace('-', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filtro-grupo">
                <label>Viscosidad</label>

                <select
                  name="viscosidad"
                  value={filtros.viscosidad}
                  onChange={handleFiltroChange}
                >
                  <option value="">Todas</option>

                  {opcionesFiltros.viscosidades.map(visc => (
                    <option key={visc} value={visc}>
                      {visc}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="filtro-grupo">
            <label>Marca</label>

            <select
              name="marca"
              value={filtros.marca}
              onChange={handleFiltroChange}
            >
              <option value="">Todas</option>

              {opcionesFiltros.marcas.map(marca => (
                <option key={marca} value={marca}>
                  {marca}
                </option>
              ))}
            </select>
          </div>
        </aside>

        <main className="productos-grid">
          {cargando ? (
            <div className="loading">
              Cargando productos...
            </div>
          ) : errorProductos ? (
            <div className="no-productos" role="alert">
              <p>{errorProductos}</p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={reintentar}
              >
                Reintentar
              </button>
            </div>
          ) : productos.length === 0 ? (
            <div className="no-productos">
              <p>
                No se encontraron productos con los filtros seleccionados
              </p>
            </div>
          ) : (
            productos.map(producto => (
              <div key={producto.id} className="producto-card">
                <div className="producto-imagen">
                  {producto.imagen_url ? (
                    <img
                      src={producto.imagen_url}
                      alt={producto.nombre}
                    />
                  ) : (
                    <div className="producto-icono">
                      {obtenerImagenPorTipo(producto.tipo)}
                    </div>
                  )}

                  <span className="producto-tipo-badge">
                    {producto.tipo}
                  </span>
                </div>

                <div className="producto-info">
                  <h3>{producto.nombre}</h3>

                  <p className="producto-marca">
                    {producto.marca}
                  </p>

                  {producto.viscosidad && (
                    <span className="producto-caracteristica">
                      Viscosidad: {producto.viscosidad}
                    </span>
                  )}

                  {producto.tipo_aceite && (
                    <span className="producto-caracteristica">
                      {producto.tipo_aceite}
                    </span>
                  )}

                  <p className="producto-precio">
                    ${parseFloat(producto.precio).toFixed(2)}
                  </p>

                  <div className="producto-acciones">
                    <Link
                      to={`/producto/${producto.id}`}
                      className="btn btn-ver"
                    >
                      Ver Detalles
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleAgregarCarrito(producto)}
                      className="btn btn-agregar"
                    >
                      🛒 Agregar
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </main>
      </div>
    </div>
  );
};

export default Catalogo;
