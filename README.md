# Lubricadora App

**Aplicación web Full Stack para la consulta de productos automotrices, gestión de inventario, cotizaciones y analítica comercial.**

[Explorar la demostración en vivo](https://lubricadora-app-demo.vercel.app)

Proyecto de portafolio desarrollado por **Roy Laaz**. Integra un catálogo público, un flujo de cotizaciones y un panel administrativo con indicadores y visualizaciones, sobre una arquitectura cliente-servidor desplegada en la nube.

## Demostración

La versión publicada utiliza datos ficticios y funciona en **modo de solo lectura**. Las cuentas de prueba permiten explorar las funcionalidades sin crear una cuenta personal. Los importes y las existencias de la instalación local pueden diferir de los de la demostración alojada, porque son datos ficticios preparados para cada entorno.

| Perfil | Correo | Contraseña demostrativa |
| --- | --- | --- |
| Cliente demo | `cliente.demo@example.com` | `ClienteDemo2026!` |
| Administrador demo | `admin.demo@example.com` | `LubriDemo2026!` |

Estas credenciales son públicas y exclusivas del entorno demostrativo. No son credenciales de producción.

### Recorrido recomendado

1. Consultar el [catálogo](https://lubricadora-app-demo.vercel.app/catalogo), sus filtros y el detalle de los productos.
2. Agregar productos al carrito y explorar la solicitud de cotización sin enviarla.
3. Iniciar sesión como cliente demo y consultar el historial de cotizaciones.
4. Iniciar sesión como administrador demo y abrir el menú **Gestión** para explorar los productos y el [panel de cotizaciones](https://lubricadora-app-demo.vercel.app/admin/cotizaciones). El [dashboard comercial](https://lubricadora-app-demo.vercel.app/admin/reportes) tiene acceso directo en la barra de navegación.

> El registro, el envío de nuevas cotizaciones, las modificaciones de productos y los cambios de estado están deshabilitados en la demostración. Los controles administrativos permiten visualizar el funcionamiento previsto del sistema.

La navegación se adapta a pantallas pequeñas mediante un menú desplegable y destaca la sección activa.

## Problema y solución

La gestión de un catálogo de lubricantes y repuestos requiere centralizar información de productos, existencias y solicitudes comerciales. Cuando esta información se administra de forma dispersa, resulta más difícil consultar la disponibilidad de productos, seguir el estado de las cotizaciones y analizar la demanda.

Lubricadora App propone una solución web que integra el catálogo, los usuarios, las cotizaciones, el inventario y las estadísticas administrativas en una misma aplicación.

## Vista previa

### Catálogo de productos
![Catálogo de productos](docs/capturas/catalogo.png)

### Gestión de cotizaciones
![Gestión de cotizaciones](docs/capturas/cotizaciones.png)

### Dashboard comercial
![Dashboard comercial](docs/capturas/dashboard.png)

### Detalle de cotización
![Detalle de cotización](docs/capturas/detalle-cotizacion.png)

## Funcionalidades principales

| Módulo | Funcionalidades |
| --- | --- |
| Catálogo público | Búsqueda optimizada con debounce y cancelación de solicitudes anteriores; filtros por tipo, marca y propiedades del aceite; imágenes WebP y detalle de productos. |
| Carrito y cotización | Selección de productos y cantidades, cálculo de importe y flujo de solicitud. |
| Portal de cliente | Autenticación, consulta de cotizaciones propias, seguimiento de estados y detalle de los productos solicitados. |
| Gestión de productos | Consulta de referencias, precios y existencias; operaciones administrativas restringidas por permisos. |
| Gestión de cotizaciones | Búsqueda por ID, nombre, correo o empresa; filtros combinados por estado y fechas; ordenamiento, paginación e indicadores de resumen. |
| Dashboard comercial | Indicadores agregados, filtros de año y mes, distribución por estado, evolución de solicitudes e importes, ranking de productos más solicitados, inventario y alertas de existencias. |

## Tecnologías

| Capa | Herramientas |
| --- | --- |
| Frontend | React, Vite, JavaScript, React Router, Axios, Chart.js, CSS |
| Backend | Node.js, Express, API REST |
| Base de datos | PostgreSQL, node-postgres |
| Autenticación | JWT, bcryptjs |
| Seguridad y controles | Autorización por roles, Helmet, CORS, limitación de solicitudes, modo demostrativo |
| Despliegue | Vercel (frontend), Render (backend), Neon (PostgreSQL) |
| Control de versiones | Git y GitHub |

## Arquitectura

El frontend consume una API REST desarrollada en Node.js. El backend concentra la lógica de negocio, aplica las restricciones de acceso y consulta PostgreSQL. Las imágenes de los productos se sirven como recursos estáticos desde el frontend.

```mermaid
flowchart LR
    U["Usuario / administrador demo"] --> F["React + Vite · Vercel"]
    F -->|"HTTPS · REST / JSON"| A["Node.js + Express · Render"]
    A --> M["Middleware · JWT y roles"]
    M --> C["Controladores y modelos"]
    C -->|"SQL parametrizado"| DB[("PostgreSQL · Neon")]
    F --> I["Imágenes WebP estáticas"]
    DB -->|"Indicadores agregados"| C
```

### Modelo de datos

```mermaid
erDiagram
    USUARIOS o|--o{ COTIZACIONES : solicita
    COTIZACIONES ||--o{ COTIZACION_ITEMS : incluye
    PRODUCTOS ||--o{ COTIZACION_ITEMS : referencia
    COTIZACIONES ||--o{ HISTORIAL_COTIZACIONES : registra
    USUARIOS o|--o{ HISTORIAL_COTIZACIONES : modifica
```

- **usuarios:** identidad y roles de acceso.
- **productos:** catálogo, precio, atributos y stock.
- **cotizaciones:** solicitudes, estado, total y fecha de creación.
- **cotizacion_items:** productos solicitados, cantidades, precios unitarios y subtotales.
- **historial_cotizaciones:** registro de cambios de estado.

## Analítica comercial

El dashboard utiliza un endpoint agregado de solo lectura que devuelve indicadores y series para el año y mes seleccionados. El filtrado se realiza sobre la fecha de creación de las cotizaciones, expresada en el horario de Ecuador continental.

| Indicador | Interpretación |
| --- | --- |
| Cotizaciones | Número de solicitudes creadas durante el período. |
| Importe cotizado | Suma de los importes de todas las cotizaciones del período. |
| Importe pagado | Suma de las cotizaciones del período cuyo estado actual es pagado. |
| Tasa de pagadas | Cotizaciones actualmente pagadas divididas para el total del período. |
| Promedio por cotización | Importe promedio de las solicitudes del período. |
| En gestión | Solicitudes pendientes, en proceso o cotizadas. |

El ranking se basa en las unidades solicitadas, no en unidades vendidas. Los indicadores de inventario representan el **stock actual** de los productos activos; el criterio demostrativo de stock bajo es de 1 a 10 unidades (0 significa agotado).

El importe pagado no equivale a un flujo de caja mensual: se clasifica según el estado actual de las cotizaciones creadas en el período. No se atribuye una fecha de pago que el modelo de datos no permita verificar.

## Seguridad y roles

| Operación | Cliente | Administrador demo | Administrador real |
| --- | :---: | :---: | :---: |
| Consultar catálogo | Sí | Sí | Sí |
| Consultar cotizaciones propias | Sí | — | — |
| Consultar panel administrativo | No | Sí | Sí |
| Consultar dashboard e inventario | No | Sí | Sí |
| Modificar productos y estados | No | No | Sí |
| Enviar solicitudes y registrar usuarios | No en demo | No en demo | No en demo |

Nota: las operaciones administrativas de escritura solo están disponibles fuera del modo demostrativo y con el rol autorizado. El administrador real no se ofrece como cuenta pública.

Principales controles implementados:

- Autenticación mediante JWT (HS256, sesiones de 2 horas) y contraseñas almacenadas con hash bcrypt.
- Autorización de rutas administrativas en el backend, además de la navegación controlada en el frontend.
- Protección global de solo lectura activada por defecto (solo `DEMO_MODE=false` habilita la escritura); el administrador demostrativo está restringido al modo demo.
- Consultas parametrizadas, listas de campos autorizados para las actualizaciones y validación de entradas en el backend.
- Limitación temporal de solicitudes y de intentos de inicio de sesión, límite de tamaño del cuerpo, CORS y cabeceras HTTP mediante Helmet.
- Errores HTTP controlados sin exposición de mensajes internos ni credenciales.
- Datos ficticios y funcionalidades de correo deshabilitadas en la demostración.

El modo demostrativo es una medida de control de acceso y no sustituye una auditoría de seguridad, pruebas de penetración ni otros controles requeridos para producción.

## API REST

Selección de los endpoints principales. Los endpoints de consulta administrativa requieren autenticación y un rol permitido según el backend.

| Método | Endpoint | Propósito |
| --- | --- | --- |
| GET | `/api/productos` | Catálogo y búsqueda con filtros. |
| GET | `/api/productos/filtros` | Opciones de filtrado. |
| GET | `/api/productos/:id` | Detalle de producto. |
| POST | `/api/auth/login` | Autenticación. |
| GET | `/api/cotizaciones` | Listado autorizado según el rol. |
| GET | `/api/cotizaciones/:id` | Detalle autorizado. |
| GET | `/api/cotizaciones/reportes/dashboard?anio=2026&mes=0` | Indicadores agregados; mes 0 representa todo el año. |

Las operaciones reales de escritura se restringen mediante las reglas del modo demostrativo y los permisos del backend.

## Estructura del repositorio

```text
lubricadora-app-demo/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── images/productos/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       │   └── admin/
│       ├── services/
│       ├── styles/
│       └── utils/
├── CreadDB.sql
└── README.md
```

## Ejecutar el proyecto localmente

Es posible reproducir la demostración sin acceder a la base de datos desplegada.

### Requisitos

- Git.
- Node.js 22.12 o superior (compatible con las dependencias actuales de Vite 7).
- npm.
- PostgreSQL local.
- Acceso al repositorio.

### 1. Clonar el repositorio

```bash
git clone https://github.com/RoyLaaz/lubricadora-app-demo.git
cd lubricadora-app-demo
```

Si el repositorio es privado, necesitarás autorización de acceso.

### 2. Crear una base de datos local nueva

Desde pgAdmin o psql, crea una base de datos vacía llamada `lubricadora_demo_local` y ejecuta en ella el archivo completo `CreadDB.sql` una sola vez.

En pgAdmin, selecciona esa base de datos, abre **Query Tool**, abre el archivo SQL y ejecuta todo su contenido. Alternativamente, desde la raíz del repositorio, con psql disponible:

```bash
psql -h 127.0.0.1 -U postgres -d lubricadora_demo_local -v ON_ERROR_STOP=1 -f CreadDB.sql
```

El único script SQL inicializa:

- Las cinco tablas, restricciones, índices y disparadores de actualización.
- Diez productos de ejemplo con precios, stock e imágenes; incluye un producto agotado y dos con stock bajo.
- Dos cuentas ficticias: cliente demo y administrador demo, con hashes bcrypt compatibles con el backend.
- Veinticuatro cotizaciones ficticias repartidas en los últimos 120 días, ocho asociadas al cliente demo, con estados variados, ítems y totales calculados desde PostgreSQL.

Una transacción protege la inicialización; las verificaciones internas comprueban las cantidades, las imágenes y la consistencia de los importes antes de confirmar los datos. No se crea ningún administrador real ni se necesitan scripts JavaScript adicionales para inicializar la base.

**No ejecutes el archivo en Neon, en producción ni sobre una base existente.** Está preparado únicamente para una base nueva llamada `lubricadora_demo_local` y una conexión local. No elimina ni migra datos existentes. Si ya tienes la demostración publicada, sus datos no necesitan modificarse.

### 3. Configurar el backend

```bash
cd backend
npm ci
```

Crea un archivo `.env` local a partir de la plantilla de configuración del proyecto. Como referencia, estos son los parámetros de una instalación local de solo lectura:

```dotenv
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=lubricadora_demo_local
DB_USER=postgres
DB_PASSWORD=REEMPLAZAR_POR_CLAVE_LOCAL
JWT_SECRET=REEMPLAZAR_POR_SECRETO_ALEATORIO
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
DEMO_MODE=true
EMAIL_ENABLED=false
```

Genera un secreto JWT exclusivo para tu entorno local. No utilices credenciales del servicio desplegado ni configures `DATABASE_URL` para esta inicialización local. Mantén el correo deshabilitado y no ejecutes `init-admin.js` para esta modalidad: las dos cuentas demo se crean desde SQL.

### 4. Iniciar la API

```bash
npm run dev
```

La API estará disponible en `http://localhost:5000/api`.

### 5. Configurar e iniciar el frontend

En una terminal independiente, desde la raíz del repositorio:

```bash
cd frontend
npm ci
```

Configura el archivo `.env` local:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_DEMO_MODE=true
```

Inicia Vite:

```bash
npm run dev
```

Accede a `http://localhost:3000` y utiliza las cuentas demostrativas descritas arriba.

> Nunca incluyas archivos `.env`, credenciales reales ni dependencias `node_modules/` en los commits. Los servicios de correo y reCAPTCHA no son necesarios para explorar la modalidad de solo lectura.

## Pruebas y validación

La implementación ha sido revisada mediante casos de prueba para la búsqueda, filtros combinados, ordenamiento, rangos de fechas, períodos vacíos, cálculos de indicadores y validación de parámetros del dashboard. La comprobación de una instalación local nueva desde SQL y de los tamaños de pantalla forma parte de las verificaciones recomendadas antes de publicar el repositorio.

Para ejecutar las pruebas aisladas de seguridad (sin conexión a PostgreSQL ni servicios externos), desde la carpeta `backend`:

```bash
node --test tests/seguridad.test.cjs
```

Estas verificaciones complementan las pruebas funcionales y no reemplazan una auditoría de dependencias (`npm audit`) ni la comprobación de la aplicación desplegada. Los listados de productos y cotizaciones tienen un máximo de 500 registros por respuesta; para volúmenes mayores se requiere paginación integrada en la interfaz.

## Alcance del proyecto

Esta versión está orientada a mostrar el diseño y las capacidades técnicas de la aplicación. Utiliza datos ficticios y no procesa pagos reales. Las imágenes del catálogo son referenciales, generadas para la demostración, y no corresponden a fotografías o empaques oficiales de las marcas.

## Autor

**Roy Laaz** · Desarrollo Full Stack y análisis de datos

[GitHub — RoyLaaz](https://github.com/RoyLaaz)

---
