import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { CarritoProvider } from './context/CarritoContext';

import Navbar from './components/Navbar';
import Home from './pages/Home';
import Catalogo from './pages/Catalogo';
import ProductoDetalle from './pages/Productodetalle';
import Carrito from './pages/Carrito';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Cotizaciones from './pages/Cotizaciones';
import AdminProductos from './pages/admin/AdminProductos.jsx';
import AdminCotizaciones from './pages/admin/AdminCotizaciones.jsx';
import Reportes from './pages/admin/Reportes.jsx';

import './App.css';

// Componente para rutas protegidas
const RutaProtegida = ({ children }) => {
  const { usuario } = useAuth();
  return usuario ? children : <Navigate to="/login" />;
};

// Componente para rutas de admin
const RutaAdmin = ({ children }) => {
  const { usuario, esAdmin } = useAuth();
  
  if (!usuario) {
    return <Navigate to="/login" />;
  }
  
  if (!esAdmin()) {
    return <Navigate to="/" />;
  }
  
  return children;
};

function AppRoutes() {
  const { modoDemo } = useAuth();

  return (
    <div className="app">
      <Navbar />
      <main className="main-content">
        <div className="content-container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/producto/:id" element={<ProductoDetalle />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={modoDemo ? <Navigate to="/" replace /> : <Registro />} />          
          <Route
            path="/cotizaciones"
            element={
              <RutaProtegida>
                <Cotizaciones />
              </RutaProtegida>
            }
          />
          
          <Route
            path="/admin/productos"
            element={
              <RutaAdmin>
                <AdminProductos />
              </RutaAdmin>
            }
          />
          
          <Route
            path="/admin/cotizaciones"
            element={
              <RutaAdmin>
                <AdminCotizaciones />
              </RutaAdmin>
            }
          />
          
          <Route
            path="/admin/reportes"
            element={
              <RutaAdmin>
                <Reportes />
              </RutaAdmin>
            }
          />
          
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        </div>
      </main>
      
      <footer className="footer">
        <p>&copy; 2026 Lubricadora. Todos los derechos reservados.</p>
      </footer>
      
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
      
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <CarritoProvider>
          <AppRoutes />
        </CarritoProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
