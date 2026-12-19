import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCarrito } from '../context/CarritoContext';
import '../styles/Navbar.css';
import logo from '../assets/logo2.png';

const Navbar = () => {
  const { usuario, logout, esAdmin, modoDemo } = useAuth();
  const { obtenerCantidadTotal } = useCarrito();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [gestionAbierta, setGestionAbierta] = useState(false);
  const navRef = useRef(null);
  const gestionRef = useRef(null);
  const menuBtnRef = useRef(null);
  const gestionBtnRef = useRef(null);

  const administrador = Boolean(usuario) && esAdmin();
  const cantidad = obtenerCantidadTotal();
  const gestionActiva = pathname.startsWith('/admin/productos') ||
    pathname.startsWith('/admin/cotizaciones');
  const inicial = usuario?.nombre?.trim().charAt(0).toUpperCase() || 'U';

  const cerrarMenus = () => {
    setMenuAbierto(false);
    setGestionAbierta(false);
  };

  useEffect(() => {
    setMenuAbierto(false);
    setGestionAbierta(false);
  }, [pathname]);

  useEffect(() => {
    // Cerrar ambos menús al interactuar fuera de la navegación.
    const alPulsarFuera = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setMenuAbierto(false);
        setGestionAbierta(false);
      } else if (!gestionRef.current?.contains(event.target)) {
        setGestionAbierta(false);
      }
    };

    const alPulsarTecla = (event) => {
      if (event.key !== 'Escape') return;
      if (gestionAbierta) {
        setGestionAbierta(false);
        gestionBtnRef.current?.focus();
      } else if (menuAbierto) {
        setMenuAbierto(false);
        menuBtnRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', alPulsarFuera);
    document.addEventListener('keydown', alPulsarTecla);
    return () => {
      document.removeEventListener('pointerdown', alPulsarFuera);
      document.removeEventListener('keydown', alPulsarTecla);
    };
  }, [gestionAbierta, menuAbierto]);

  const handleLogout = () => {
    cerrarMenus();
    logout();
    navigate('/login');
  };

  const toggleMenu = () => {
    setMenuAbierto((anterior) => !anterior);
    setGestionAbierta(false);
  };

  return (
    <nav className="navbar" aria-label="Navegación principal" ref={navRef}>
      <div className="navbar-container">
        <Link to="/" className="navbar-logo" onClick={cerrarMenus}>
          <img src={logo} alt="" className="logo-img" />
          <span className="logo-text">Lubricadora</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          onClick={toggleMenu}
          aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={menuAbierto}
          aria-controls="navbar-menu"
          ref={menuBtnRef}
        >
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
        </button>

        <div id="navbar-menu" className={`navbar-menu ${menuAbierto ? 'is-open' : ''}`}>
          <ul className="navbar-links">
            <li><NavLink to="/" end onClick={cerrarMenus}>Inicio</NavLink></li>
            <li><NavLink to="/catalogo" onClick={cerrarMenus}>Catálogo</NavLink></li>
            {usuario && (
              <li><NavLink to="/cotizaciones" onClick={cerrarMenus}>Mis Cotizaciones</NavLink></li>
            )}
            {administrador && (
              <>
                <li className="navbar-group" ref={gestionRef}>
                  <button
                    type="button"
                    className={`nav-dropdown-toggle ${gestionActiva ? 'active' : ''}`}
                    aria-expanded={gestionAbierta}
                    aria-controls="navbar-gestion"
                    onClick={() => setGestionAbierta((anterior) => !anterior)}
                    ref={gestionBtnRef}
                  >
                    Gestión <span className="nav-chevron" aria-hidden="true"></span>
                  </button>
                  <ul className="nav-dropdown" id="navbar-gestion" hidden={!gestionAbierta}>
                    <li><NavLink to="/admin/productos" onClick={cerrarMenus}>Gestión de productos</NavLink></li>
                    <li><NavLink to="/admin/cotizaciones" onClick={cerrarMenus}>Gestión de cotizaciones</NavLink></li>
                  </ul>
                </li>
                <li><NavLink to="/admin/reportes" onClick={cerrarMenus}>Dashboard</NavLink></li>
              </>
            )}
          </ul>

          <ul className="navbar-account">
            {usuario ? (
              <>
                <li className="navbar-user" title={usuario.nombre}>
                  <span className="navbar-avatar" aria-hidden="true">{inicial}</span>
                  <span className="navbar-user-name">{usuario.nombre}</span>
                </li>
                <li>
                  <button type="button" onClick={handleLogout} className="btn-logout">
                    Cerrar Sesión
                  </button>
                </li>
              </>
            ) : (
              <>
                <li><NavLink to="/login" onClick={cerrarMenus}>Iniciar Sesión</NavLink></li>
                {!modoDemo && (
                  <li><NavLink to="/registro" onClick={cerrarMenus}>Registrarse</NavLink></li>
                )}
              </>
            )}

            {!administrador && (
              <li>
                <NavLink to="/carrito" className="carrito-link" onClick={cerrarMenus}>
                  <span aria-hidden="true">🛒</span> Carrito
                  {cantidad > 0 && <span className="carrito-badge">{cantidad}</span>}
                </NavLink>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
