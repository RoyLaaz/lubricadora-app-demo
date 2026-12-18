import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const usuarioGuardado = localStorage.getItem('usuario');
    const token = localStorage.getItem('token');
    
    if (usuarioGuardado && token) {
      setUsuario(JSON.parse(usuarioGuardado));
    }
    setCargando(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { usuario, token } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('usuario', JSON.stringify(usuario));
      setUsuario(usuario);
      
      return { success: true, usuario };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.mensaje || 'Error al iniciar sesión' 
      };
    }
  };

  const registrar = async (datos) => {
    try {
      const response = await api.post('/auth/registro', datos);
      const { usuario, token } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('usuario', JSON.stringify(usuario));
      setUsuario(usuario);
      
      return { success: true, usuario };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.mensaje || 'Error al registrarse' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
  };

  const actualizarPerfil = async (datos) => {
    try {
      const response = await api.put('/auth/perfil', datos);
      const usuarioActualizado = response.data.usuario;
      
      localStorage.setItem('usuario', JSON.stringify(usuarioActualizado));
      setUsuario(usuarioActualizado);
      
      return { success: true, usuario: usuarioActualizado };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.mensaje || 'Error al actualizar perfil' 
      };
    }
  };

  const modoDemo = import.meta.env.VITE_DEMO_MODE === 'true';

  // Permite acceder al panel administrativo
  const esAdmin = () =>
    ['admin', 'admin_demo'].includes(usuario?.rol);

  // Identifica al administrador real
  const esAdminReal = () =>
    usuario?.rol === 'admin';

  // Permite modificar información únicamente fuera de la demo
  const puedeEditarAdmin = () =>
    esAdminReal() && !modoDemo;

  const value = {
    usuario,
    cargando,
    login,
    registrar,
    logout,
    actualizarPerfil,
    esAdmin,
    esAdminReal,
    puedeEditarAdmin,
    modoDemo
  };

  return (
    <AuthContext.Provider value={value}>
      {!cargando && children}
    </AuthContext.Provider>
  );
};