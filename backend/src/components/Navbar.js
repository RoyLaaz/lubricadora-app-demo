import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCarrito } from '../context/CarritoContext';
import '../styles/Navbar.css';

const Navbar = () => {
  const { usuario, logout, esAdmin } = useAuth();
  const { obtenerCantidadTotal } = useCarrito();
  const navigate = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleMenu = () => {
    setMenuAbierto(!menuAbierto);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">🔧</span>
          Lubricadora
        </Link>

        <button className="menu-toggle" onClick={toggleMenu}>
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul className={`navbar-menu ${menuAbierto ? 'active' : ''}`}>
          <li><Link to="/" onClick={() => setMenuAbierto(false)}>Inicio</Link></li>
          <li><Link to="/catalogo" onClick={() => setMenuAbierto(false)}>Catálogo</Link></li>
          
          {usuario ? (
            <>
              <li><Link to="/cotizaciones" onClick={() => setMenuAbierto(false)}>
                Mis Cotizaciones
              </Link></li>
              
              {esAdmin() && (
                <>
                  <li><Link to="/admin/productos" onClick={() => setMenuAbierto(false)}>
                    Gestión Productos
                  </Link></li>
                  <li><Link to="/admin/cotizaciones" onClick={() => setMenuAbierto(false)}>
                    Gestión Cotizaciones
                  </Link></li>
                  <li><Link to="/admin/reportes" onClick={() => setMenuAbierto(false)}>
                    Reportes
                  </Link></li>
                </>
              )}
              
              <li className="navbar-user">
                <span>👤 {usuario.nombre}</span>
              </li>
              <li>
                <button onClick={handleLogout} className="btn-logout">
                  Cerrar Sesión
                </button>
              </li>
            </>
          ) : (
            <>
              <li><Link to="/login" onClick={() => setMenuAbierto(false)}>
                Iniciar Sesión
              </Link></li>
              <li><Link to="/registro" onClick={() => setMenuAbierto(false)}>
                Registrarse
              </Link></li>
            </>
          )}

          {!esAdmin() && (
            <li>
              <Link to="/carrito" className="carrito-link" onClick={() => setMenuAbierto(false)}>
                🛒 Carrito
                {obtenerCantidadTotal() > 0 && (
                  <span className="carrito-badge">{obtenerCantidadTotal()}</span>
                )}
              </Link>
            </li>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;