import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Home.css';

const Home = () => {
  return (
    <div className="home-container">
      <section className="hero">
        <div className="hero-content">
          <h1>Bienvenido a Lubricadora</h1>
          <p className="hero-subtitle">
            Tu distribuidor confiable de aceites, filtros y aditivos automotrices
          </p>
          <div className="hero-buttons">
            <Link to="/catalogo" className="btn btn-primary btn-large">
              Ver Catálogo
            </Link>
            <Link to="/carrito" className="btn btn-outline btn-large">
              Solicitar Cotización
            </Link>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2 className="section-title">¿Por qué elegirnos?</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🛢️</div>
              <h3>Amplio Catálogo</h3>
              <p>Contamos con una gran variedad de aceites, filtros y aditivos de las mejores marcas</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>Cotización Rápida</h3>
              <p>Recibe tu cotización en tiempo récord con seguimiento en línea</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">✅</div>
              <h3>Calidad Garantizada</h3>
              <p>Todos nuestros productos son originales y certificados</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🚚</div>
              <h3>Entrega a Domicilio</h3>
              <p>Llevamos tus productos donde los necesites</p>
            </div>
          </div>
        </div>
      </section>

      <section className="categories">
        <div className="container">
          <h2 className="section-title">Nuestros Productos</h2>
          <div className="categories-grid">
            <Link to="/catalogo?tipo=aceite" className="category-card">
              <div className="category-icon">🛢️</div>
              <h3>Aceites</h3>
              <p>Sintéticos, minerales y semi-sintéticos</p>
            </Link>
            <Link to="/catalogo?tipo=filtro" className="category-card">
              <div className="category-icon">🔧</div>
              <h3>Filtros</h3>
              <p>De aceite, aire y combustible</p>
            </Link>
            <Link to="/catalogo?tipo=aditivo" className="category-card">
              <div className="category-icon">⚗️</div>
              <h3>Aditivos</h3>
              <p>Para motor, combustible y más</p>
            </Link>
          </div>
        </div>
      </section>

      <section className="cta-video">
        <video
          className="cta-video-bg"
          autoPlay
          loop
          muted
          playsInline
        >
          <source src="/videos/cta-lubricadora.mp4" type="video/mp4" />
          Tu navegador no soporta videos HTML5.
        </video>

        <div className="cta-overlay"></div>

        <div className="cta-content">
          <h2>¿Listo para comenzar?</h2>
          <p>Explora nuestro catálogo y solicita tu cotización hoy mismo</p>
          <Link to="/catalogo" className="btn btn-primary btn-large">
            Explorar Catálogo
          </Link>
        </div>
      </section>

    </div>
  );
};

export default Home;