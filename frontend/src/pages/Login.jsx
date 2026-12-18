import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { toast } from 'react-toastify';
import '../styles/Auth.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [cargando, setCargando] = useState(false);
  const { login, modoDemo } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);

    try {
      const resultado = await login(formData.email, formData.password);
      
      if (resultado.success) {
        toast.success('¡Bienvenido!');
        navigate('/');
      } else {
        toast.error(resultado.error);
      }
    } catch (error) {
      toast.error('Error al iniciar sesión');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Iniciar Sesión</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="form-control"
              required
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="form-control"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={cargando}>
            {cargando ? 'Cargando...' : 'Iniciar Sesión'}
          </button>
        </form>

        {!modoDemo && (
          <p className="auth-footer">
            ¿No tienes cuenta? <Link to="/registro">Regístrate aquí</Link>
          </p>
        )}

        {modoDemo && (
          <div className="aviso-demo">
            Estás accediendo a una versión demostrativa.
            No es necesario crear una cuenta personal.
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
