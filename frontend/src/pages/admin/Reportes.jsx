import React, { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title } from 'chart.js';
import { Pie, Bar, Line } from 'react-chartjs-2';
import api from '../../services/api';
import { toast } from 'react-toastify';
import '../../styles/Reportes.css';

// Registrar componentes de Chart.js
ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title
);

const Reportes = () => {
  const [estadisticas, setEstadisticas] = useState(null);
  const [cotizacionesPorMes, setCotizacionesPorMes] = useState([]);
  const [productosMasCotizados, setProductosMasCotizados] = useState([]);
  const [productosPorTipo, setProductosPorTipo] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [añoSeleccionado, setAñoSeleccionado] = useState(new Date().getFullYear());

  useEffect(() => {
    cargarDatos();
  }, [añoSeleccionado]);

  const cargarDatos = async () => {
    try {
      setCargando(true);

      // Cargar estadísticas generales
      const statsResponse = await api.get('/cotizaciones/reportes/estadisticas');
      setEstadisticas(statsResponse.data.estadisticas);

      // Cargar cotizaciones por mes
      const mesesResponse = await api.get(`/cotizaciones/reportes/por-mes?año=${añoSeleccionado}`);
      setCotizacionesPorMes(mesesResponse.data.datos);

      // Cargar productos más cotizados
      const productosResponse = await api.get('/cotizaciones/reportes/productos-mas-cotizados?limite=10');
      setProductosMasCotizados(productosResponse.data.productos);

      // Cargar productos por tipo
      const tiposResponse = await api.get('/productos/estadisticas/tipo');
      setProductosPorTipo(tiposResponse.data.estadisticas);

    } catch (error) {
      toast.error('Error al cargar reportes');
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  // Configuración de gráfica de estados de cotizaciones (Pie)
  const dataEstadosCotizaciones = {
    labels: ['Pendientes', 'En Proceso', 'Cotizados', 'Rechazados'],
    datasets: [{
      data: estadisticas ? [
        estadisticas.pendientes,
        estadisticas.en_proceso,
        estadisticas.cotizados,
        estadisticas.rechazados
      ] : [],
      backgroundColor: [
        '#fbbf24',
        '#3b82f6',
        '#10b981',
        '#ef4444'
      ],
      borderWidth: 2,
      borderColor: '#fff'
    }]
  };

  // Configuración de gráfica de cotizaciones por mes (Line)
  const dataCotizacionesMes = {
    labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    datasets: [{
      label: 'Cotizaciones',
      data: (() => {
        const datos = new Array(12).fill(0);
        cotizacionesPorMes.forEach(item => {
          datos[parseInt(item.mes) - 1] = parseInt(item.cantidad);
        });
        return datos;
      })(),
      borderColor: '#667eea',
      backgroundColor: 'rgba(102, 126, 234, 0.1)',
      tension: 0.4,
      fill: true
    }]
  };

  // Configuración de gráfica de productos más cotizados (Bar)
  const dataProductosMasCotizados = {
    labels: productosMasCotizados.map(p => p.nombre.substring(0, 20) + '...'),
    datasets: [{
      label: 'Veces Cotizado',
      data: productosMasCotizados.map(p => parseInt(p.veces_cotizado)),
      backgroundColor: 'rgba(102, 126, 234, 0.7)',
      borderColor: '#667eea',
      borderWidth: 2
    }]
  };

  // Configuración de gráfica de productos por tipo (Pie)
  const dataProductosTipo = {
    labels: productosPorTipo.map(t => t.tipo.charAt(0).toUpperCase() + t.tipo.slice(1) + 's'),
    datasets: [{
      data: productosPorTipo.map(t => parseInt(t.cantidad)),
      backgroundColor: [
        '#667eea',
        '#764ba2',
        '#f093fb'
      ],
      borderWidth: 2,
      borderColor: '#fff'
    }]
  };

  const optionsPie = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 15,
          font: {
            size: 12
          }
        }
      }
    }
  };

  const optionsBar = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  };

  const optionsLine = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  };

  if (cargando) {
    return (
      <div className="reportes-loading">
        <div className="loading-spinner"></div>
        <p>Cargando reportes...</p>
      </div>
    );
  }

  return (
    <div className="reportes-container">
      <div className="reportes-header">
        <div>
          <h1>Reportes y Analítica</h1>
          <p>Dashboard con métricas y estadísticas del sistema</p>
        </div>
        <div className="selector-año">
          <label>Año:</label>
          <select 
            value={añoSeleccionado} 
            onChange={(e) => setAñoSeleccionado(parseInt(e.target.value))}
            className="select-año"
          >
            <option value={new Date().getFullYear() - 2}>{new Date().getFullYear() - 2}</option>
            <option value={new Date().getFullYear() - 1}>{new Date().getFullYear() - 1}</option>
            <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>
          </select>
        </div>
      </div>

      {/* KPIs principales */}
      <div className="kpis-grid">
        <div className="kpi-card">
          <div className="kpi-icon">📊</div>
          <div className="kpi-content">
            <div className="kpi-valor">{estadisticas?.total_cotizaciones || 0}</div>
            <div className="kpi-label">Total Cotizaciones</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon">💰</div>
          <div className="kpi-content">
            <div className="kpi-valor">${parseFloat(estadisticas?.valor_total || 0).toFixed(2)}</div>
            <div className="kpi-label">Valor Total</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon">📈</div>
          <div className="kpi-content">
            <div className="kpi-valor">${parseFloat(estadisticas?.valor_promedio || 0).toFixed(2)}</div>
            <div className="kpi-label">Promedio por Cotización</div>
          </div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-icon">✓</div>
          <div className="kpi-content">
            <div className="kpi-valor">{estadisticas?.cotizados || 0}</div>
            <div className="kpi-label">Cotizaciones Completadas</div>
          </div>
        </div>
      </div>

      {/* Gráficas */}
      <div className="graficas-grid">
        <div className="grafica-card">
          <h3>Estados de Cotizaciones</h3>
          <div className="grafica-contenido">
            <Pie data={dataEstadosCotizaciones} options={optionsPie} />
          </div>
        </div>

        <div className="grafica-card">
          <h3>Productos por Tipo</h3>
          <div className="grafica-contenido">
            <Pie data={dataProductosTipo} options={optionsPie} />
          </div>
        </div>

        <div className="grafica-card full-width">
          <h3>Cotizaciones por Mes - {añoSeleccionado}</h3>
          <div className="grafica-contenido">
            <Line data={dataCotizacionesMes} options={optionsLine} />
          </div>
        </div>

        <div className="grafica-card full-width">
          <h3>Top 10 Productos Más Cotizados</h3>
          <div className="grafica-contenido">
            <Bar data={dataProductosMasCotizados} options={optionsBar} />
          </div>
        </div>
      </div>

      {/* Tabla de productos más cotizados */}
      <div className="tabla-card">
        <h3>Detalle: Productos Más Cotizados</h3>
        <table className="reporte-tabla">
          <thead>
            <tr>
              <th>#</th>
              <th>Producto</th>
              <th>Tipo</th>
              <th>Marca</th>
              <th>Veces Cotizado</th>
              <th>Cantidad Total</th>
            </tr>
          </thead>
          <tbody>
            {productosMasCotizados.map((producto, index) => (
              <tr key={producto.id}>
                <td className="text-center">{index + 1}</td>
                <td>{producto.nombre}</td>
                <td><span className="tipo-badge">{producto.tipo}</span></td>
                <td>{producto.marca}</td>
                <td className="text-center"><strong>{producto.veces_cotizado}</strong></td>
                <td className="text-center">{producto.cantidad_total}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {productosMasCotizados.length === 0 && (
          <div className="tabla-vacia">
            <p>No hay datos de productos cotizados</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reportes;