-- Extensión para UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'cliente' CHECK (rol IN ('admin', 'cliente', 'admin_demo')),
    telefono VARCHAR(20),
    empresa VARCHAR(150),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de productos
CREATE TABLE productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('aceite', 'filtro', 'aditivo')),
    marca VARCHAR(100),
    precio DECIMAL(10, 2),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen_url VARCHAR(500),
    activo BOOLEAN DEFAULT true,
    
    -- Campos específicos para aceites
    viscosidad VARCHAR(50),
    tipo_aceite VARCHAR(50) CHECK (tipo_aceite IN ('sintetico', 'mineral', 'semi-sintetico', NULL)),
    
    -- Campos específicos para filtros
    tipo_filtro VARCHAR(50),
    compatibilidad TEXT,
    
    -- Campos específicos para aditivos
    tipo_aditivo VARCHAR(50),
    aplicacion TEXT,
    
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de cotizaciones
CREATE TABLE cotizaciones (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    nombre_cliente VARCHAR(100) NOT NULL,
    email_cliente VARCHAR(150) NOT NULL,
    telefono_cliente VARCHAR(20),
    empresa_cliente VARCHAR(150),
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_proceso', 'cotizado', 'pagado', 'rechazado')),
    total DECIMAL(10, 2) DEFAULT 0,
    notas TEXT,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de items de cotización
CREATE TABLE cotizacion_items (
    id SERIAL PRIMARY KEY,
    cotizacion_id INTEGER REFERENCES cotizaciones(id) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id) ON DELETE CASCADE,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10, 2),
    subtotal DECIMAL(10, 2),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de historial de cotizaciones (para auditoría)
CREATE TABLE historial_cotizaciones (
    id SERIAL PRIMARY KEY,
    cotizacion_id INTEGER REFERENCES cotizaciones(id) ON DELETE CASCADE,
    estado_anterior VARCHAR(20),
    estado_nuevo VARCHAR(20),
    usuario_modificador_id INTEGER REFERENCES usuarios(id),
    comentario TEXT,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para mejorar el rendimiento
CREATE INDEX idx_productos_tipo ON productos(tipo);
CREATE INDEX idx_productos_marca ON productos(marca);
CREATE INDEX idx_productos_activo ON productos(activo);
CREATE INDEX idx_cotizaciones_estado ON cotizaciones(estado);
CREATE INDEX idx_cotizaciones_usuario ON cotizaciones(usuario_id);
CREATE INDEX idx_cotizaciones_fecha ON cotizaciones(creado_en);

-- Función para actualizar timestamp automáticamente
CREATE OR REPLACE FUNCTION actualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para actualizar timestamps
CREATE TRIGGER trigger_usuarios_timestamp
    BEFORE UPDATE ON usuarios
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_timestamp();

CREATE TRIGGER trigger_productos_timestamp
    BEFORE UPDATE ON productos
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_timestamp();

CREATE TRIGGER trigger_cotizaciones_timestamp
    BEFORE UPDATE ON cotizaciones
    FOR EACH ROW
    EXECUTE FUNCTION actualizar_timestamp();


-- Insertar productos de ejemplo
INSERT INTO productos (nombre, descripcion, tipo, marca, precio, stock, viscosidad, tipo_aceite) VALUES
('Aceite Motor 5W-30 Sintético', 'Aceite sintético de alta calidad para motores modernos', 'aceite', 'Castrol', 45.99, 100, '5W-30', 'sintetico'),
('Aceite Motor 10W-40 Semi-Sintético', 'Aceite semi-sintético para todo tipo de motores', 'aceite', 'Mobil', 35.50, 80, '10W-40', 'semi-sintetico'),
('Aceite Motor 20W-50 Mineral', 'Aceite mineral para motores con alto kilometraje', 'aceite', 'Valvoline', 28.99, 120, '20W-50', 'mineral'),
('Aceite Motor 0W-20 Sintético', 'Aceite sintético de última generación', 'aceite', 'Shell', 52.00, 60, '0W-20', 'sintetico');

INSERT INTO productos (nombre, descripcion, tipo, marca, precio, stock, tipo_filtro, compatibilidad) VALUES
('Filtro de Aceite Premium', 'Filtro de aceite de alta eficiencia', 'filtro', 'Mann', 12.50, 200, 'aceite', 'Universal'),
('Filtro de Aire Deportivo', 'Filtro de aire de alto flujo', 'filtro', 'K&N', 45.00, 50, 'aire', 'Multiple'),
('Filtro de Combustible', 'Filtro de combustible original', 'filtro', 'Bosch', 18.75, 150, 'combustible', 'Diesel/Gasolina');

INSERT INTO productos (nombre, descripcion, tipo, marca, precio, stock, tipo_aditivo, aplicacion) VALUES
('Aditivo Limpiador Motor', 'Limpia el sistema interno del motor', 'aditivo', 'Liqui Moly', 15.99, 100, 'limpiador', 'Motor'),
('Aditivo Octanaje', 'Mejora el octanaje de la gasolina', 'aditivo', 'STP', 9.99, 120, 'mejora_combustible', 'Combustible'),
('Aditivo Anti-fugas', 'Sella pequeñas fugas de aceite', 'aditivo', 'Bardahl', 22.50, 80, 'sellador', 'Sistema de aceite');

WITH mapa(nombre, marca, ruta) AS (
    VALUES
        ('Aceite Motor 5W-30 Sintético', 'Castrol', '/images/productos/aceite-5w30.webp'),
        ('Aceite Motor 10W-40 Semi-Sintético', 'Mobil', '/images/productos/aceite-10w40.webp'),
        ('Aceite Motor 20W-50 Mineral', 'Valvoline', '/images/productos/aceite-20w50.webp'),
        ('Aceite Motor 0W-20 Sintético', 'Shell', '/images/productos/aceite-0w20.webp'),
        ('Filtro de Aceite Premium', 'Mann', '/images/productos/filtro-aceite.webp'),
        ('Filtro de Aire Deportivo', 'K&N', '/images/productos/filtro-aire.webp'),
        ('Filtro de Combustible', 'Bosch', '/images/productos/filtro-combustible.webp'),
        ('Aditivo Limpiador Motor', 'Liqui Moly', '/images/productos/aditivo-limpiador.webp'),
        ('Aditivo Octanaje', 'STP', '/images/productos/aditivo-octanaje.webp'),
        ('Aditivo Anti-fugas', 'Bardahl', '/images/productos/aditivo-antifugas.webp')
),
objetivos AS (
    SELECT p.id, m.ruta
    FROM public.productos AS p
    JOIN mapa AS m
        ON p.nombre = m.nombre AND p.marca = m.marca
),
validacion AS (
    SELECT COUNT(*) = 10 AND COUNT(DISTINCT ruta) = 10 AS correcto
    FROM objetivos
)
UPDATE public.productos AS p
SET imagen_url = o.ruta
FROM objetivos AS o, validacion AS v
WHERE p.id = o.id AND v.correcto
RETURNING p.id, p.nombre, p.marca, p.imagen_url;
