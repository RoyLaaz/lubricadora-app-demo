-- Lubricadora App | Inicialización integral de la demostración LOCAL
-- Ejecutar una sola vez en PostgreSQL, en una base NUEVA y VACÍA
-- llamada lubricadora_demo_local. No ejecutar sobre Neon ni producción.
-- Incluye esquema, catálogo, imágenes, usuarios y cotizaciones ficticias.
-- Las claves demo publicadas en README.md son públicas y no son secretos.
-- Los hashes bcrypt son de esas dos cuentas demo; nunca se crea un admin real.
-- Inventario de ejemplo: un producto agotado y dos con stock bajo.
-- El stock es una fotografía inicial, no un movimiento real de inventario.
-- No se requieren extensiones adicionales: las claves primarias son SERIAL.

BEGIN;
SET LOCAL search_path TO public;
SET LOCAL TIME ZONE 'UTC';

DO $guardia$
BEGIN
    IF current_database() <> 'lubricadora_demo_local' THEN
        RAISE EXCEPTION 'Usa una base local nueva llamada lubricadora_demo_local.';
    END IF;

    -- Una conexión por socket local devuelve NULL; también se admite loopback.
    IF inet_server_addr() IS NOT NULL AND
       inet_server_addr() NOT IN ('127.0.0.1'::inet, '::1'::inet) THEN
        RAISE EXCEPTION 'La inicialización solo admite una conexión PostgreSQL local.';
    END IF;

    IF to_regclass('public.usuarios') IS NOT NULL
       OR to_regclass('public.productos') IS NOT NULL
       OR to_regclass('public.cotizaciones') IS NOT NULL
       OR to_regclass('public.cotizacion_items') IS NOT NULL
       OR to_regclass('public.historial_cotizaciones') IS NOT NULL THEN
        RAISE EXCEPTION 'La base ya contiene objetos del proyecto; no se sobrescribirán.';
    END IF;
END;
$guardia$;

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
('Aceite Motor 0W-20 Sintético', 'Aceite sintético de última generación', 'aceite', 'Shell', 52.00, 0, '0W-20', 'sintetico');

INSERT INTO productos (nombre, descripcion, tipo, marca, precio, stock, tipo_filtro, compatibilidad) VALUES
('Filtro de Aceite Premium', 'Filtro de aceite de alta eficiencia', 'filtro', 'Mann', 12.50, 200, 'aceite', 'Universal'),
('Filtro de Aire Deportivo', 'Filtro de aire de alto flujo', 'filtro', 'K&N', 45.00, 6, 'aire', 'Multiple'),
('Filtro de Combustible', 'Filtro de combustible original', 'filtro', 'Bosch', 18.75, 150, 'combustible', 'Diesel/Gasolina');

INSERT INTO productos (nombre, descripcion, tipo, marca, precio, stock, tipo_aditivo, aplicacion) VALUES
('Aditivo Limpiador Motor', 'Limpia el sistema interno del motor', 'aditivo', 'Liqui Moly', 15.99, 100, 'limpiador', 'Motor'),
('Aditivo Octanaje', 'Mejora el octanaje de la gasolina', 'aditivo', 'STP', 9.99, 9, 'mejora_combustible', 'Combustible'),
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

-- Cuentas de acceso ficticias. Hashes bcrypt (coste 10) compatibles con bcryptjs.
-- No sustituir por las credenciales reales de un administrador o de producción.
INSERT INTO usuarios (nombre, email, password, rol, empresa) VALUES
    ('Administrador Demo', 'admin.demo@example.com',
     '$2a$10$KPxlfgsyov/jJuZs/AbZQuVM8sd2A2VCfc.YSKG3hXLexA70MkvlK',
     'admin_demo', 'Empresa Demostrativa'),
    ('Cliente Demo', 'cliente.demo@example.com',
     '$2a$10$ffTHkbpa4lKjt6Jwt/lt9ORIR10qGPiJ/pEjrxg6Gv4AdQq8.B1oS',
     'cliente', 'Empresa Demostrativa');

-- 24 cotizaciones distribuidas durante aproximadamente cuatro meses.
-- Ocho pertenecen al cliente demo; las demás representan solicitudes ficticias.
-- Cada pedido incluye de uno a tres productos distintos. PostgreSQL calcula
-- los subtotales con precios del catálogo y el total como la suma de sus ítems.
-- Los estados son simulados y no implican ventas, cobros ni movimientos reales.
DO $datos_demo$
DECLARE
    v_cliente_id INTEGER;
    v_productos INTEGER[];
    v_cotizacion_id INTEGER;
    v_producto_id INTEGER;
    v_cantidad INTEGER;
    v_num_items INTEGER;
    v_estado VARCHAR(20);
    v_total DECIMAL(10, 2);
    v_fecha TIMESTAMP;
    v_es_cliente BOOLEAN;
    v_nombre VARCHAR(100);
    v_email VARCHAR(150);
    v_estados TEXT[] := ARRAY['pendiente', 'en_proceso', 'cotizado', 'pagado', 'rechazado'];
BEGIN
    SELECT id INTO STRICT v_cliente_id
    FROM usuarios
    WHERE email = 'cliente.demo@example.com' AND rol = 'cliente';

    SELECT array_agg(id ORDER BY id) INTO v_productos
    FROM productos
    WHERE activo = true AND precio IS NOT NULL AND precio >= 0;

    IF cardinality(v_productos) IS DISTINCT FROM 10 THEN
        RAISE EXCEPTION 'Se esperaban diez productos de demostración válidos.';
    END IF;

    FOR i IN 0..23 LOOP
        v_es_cliente := i % 3 = 0;
        v_estado := v_estados[(i % 5) + 1];
        -- Almacenar el mediodía de Ecuador continental como 17:00 UTC nominal.
        v_fecha := ((CURRENT_TIMESTAMP AT TIME ZONE 'America/Guayaquil')::date
                   - ((i + 1) * 5)) + TIME '17:00';
        v_nombre := CASE WHEN v_es_cliente THEN 'Cliente Demo'
                         ELSE 'Cliente Ficticio ' || (i + 1) END;
        v_email := CASE WHEN v_es_cliente THEN 'cliente.demo@example.com'
                        ELSE 'cliente' || (i + 1) || '@example.com' END;

        v_num_items := 1 + ((i / 3 + i) % 3);
        SELECT SUM(p.precio * (((i + serie.j) % 4) + 1))
        INTO v_total
        FROM generate_series(0, v_num_items - 1) AS serie(j)
        JOIN productos p
          ON p.id = v_productos[((i + serie.j * 3) % 10) + 1];

        INSERT INTO cotizaciones (
            usuario_id, nombre_cliente, email_cliente, empresa_cliente,
            estado, total, notas, creado_en, actualizado_en
        ) VALUES (
            CASE WHEN v_es_cliente THEN v_cliente_id ELSE NULL END,
            v_nombre, v_email, 'Empresa Demostrativa',
            v_estado, v_total, 'Cotización ficticia para explorar el sistema.',
            v_fecha, v_fecha
        ) RETURNING id INTO v_cotizacion_id;

        FOR j IN 0..(v_num_items - 1) LOOP
            v_producto_id := v_productos[((i + j * 3) % 10) + 1];
            v_cantidad := ((i + j) % 4) + 1;

            INSERT INTO cotizacion_items (
                cotizacion_id, producto_id, cantidad, precio_unitario,
                subtotal, creado_en
            )
            SELECT v_cotizacion_id, p.id, v_cantidad, p.precio,
                   p.precio * v_cantidad, v_fecha
            FROM productos p
            WHERE p.id = v_producto_id;
        END LOOP;

    END LOOP;
END;
$datos_demo$;

-- Verificaciones antes de confirmar la instalación.
DO $validacion$
BEGIN
    IF (SELECT COUNT(*) FROM productos) <> 10
       OR (SELECT COUNT(*) FROM productos WHERE imagen_url IS NOT NULL) <> 10
       OR (SELECT COUNT(*) FROM productos WHERE stock = 0) <> 1
       OR (SELECT COUNT(*) FROM productos WHERE stock BETWEEN 1 AND 10) <> 2
       OR (SELECT COUNT(*) FROM usuarios) <> 2
       OR (SELECT COUNT(*) FROM usuarios WHERE rol = 'admin') <> 0
       OR (SELECT COUNT(*) FROM cotizaciones) <> 24
       OR (SELECT COUNT(*) FROM cotizacion_items) <> 48
       OR (SELECT COUNT(DISTINCT estado) FROM cotizaciones) <> 5
       OR (SELECT COUNT(*) FROM cotizaciones c
           JOIN usuarios u ON u.id = c.usuario_id
           WHERE u.email = 'cliente.demo@example.com') <> 8
       OR EXISTS (
           SELECT 1 FROM cotizaciones c
           LEFT JOIN cotizacion_items ci ON ci.cotizacion_id = c.id
           GROUP BY c.id, c.total
           HAVING COUNT(ci.id) = 0 OR c.total IS DISTINCT FROM SUM(ci.subtotal)
       )
       OR EXISTS (
           SELECT 1 FROM cotizacion_items
           WHERE subtotal IS DISTINCT FROM precio_unitario * cantidad
       ) THEN
        RAISE EXCEPTION 'La validación de los datos demo falló; se revierte la inicialización.';
    END IF;
END;
$validacion$;

COMMIT;

-- Resumen para confirmar el resultado, sin mostrar contraseñas ni hashes.
SELECT
    (SELECT COUNT(*) FROM usuarios) AS usuarios_demo,
    (SELECT COUNT(*) FROM productos) AS productos,
    (SELECT COUNT(*) FROM cotizaciones) AS cotizaciones,
    (SELECT COUNT(*) FROM cotizacion_items) AS items,
    (SELECT COUNT(*) FROM productos WHERE stock = 0) AS productos_agotados,
    (SELECT COUNT(*) FROM productos WHERE stock BETWEEN 1 AND 10) AS stock_bajo;
