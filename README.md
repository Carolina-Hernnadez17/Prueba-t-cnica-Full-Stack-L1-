# Datalysis Dashboard - Full Stack Challenge

Dashboard comercial para monitorear el desempeño de ventas con una arquitectura analítica basada en esquema estrella, una API en Express y un frontend en Next.js.

## Overview

El sistema permite:

- Visualizar KPIs clave de negocio
- Analizar tendencias de revenue
- Consultar rankings de productos
- Aplicar filtros dinámicos por fecha, estado de orden y estado del cliente

## Tech Stack

**Frontend**
- Next.js
- React
- TypeScript

**Backend**
- Node.js
- Express
- TypeScript

**Base de datos**
- PostgreSQL

**Infraestructura**
- Docker Compose

## Setup y comandos

### Requisitos

- Node.js 20 o superior
- Docker y Docker Compose

### Instalar dependencias

```bash
cd backend
npm install

cd ../frontend
npm install
```

### Levantar la base de datos y la app con Docker

```bash
docker compose up --build
```

### Ejecutar el backend en local

```bash
cd backend
npm run dev
```

### Ejecutar el frontend en local

```bash
cd frontend
npm run dev
```

### Ejecutar el ETL

```bash
cd backend
npm run etl
```

### Ejecutar tests del backend

```bash
cd backend
npm test
```

## URLs

- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## Arquitectura

El backend implementa una arquitectura hexagonal:

```text
src/
├── domain/          # Entidades y contratos
├── application/     # Casos de uso
├── infrastructure/  # Acceso a datos y PostgreSQL
└── adapters/http/   # Controllers y rutas
```

### Flujo de ejecución

```text
Controller -> Use Case -> Repository -> Database
```

### Diagrama simple

```mermaid
flowchart LR
	UI[Next.js Frontend] --> API[Express API]
	API --> UC[Use Cases]
	UC --> REP[Postgres Repository]
	REP --> DB[(PostgreSQL)]
	DB --> ETL[ETL / SQL]
	ETL --> DB
```

## Modelo de Datos

La solución se organiza en capas de datos:

| Capa | Descripción |
|---|---|
| raw | Datos crudos cargados desde CSV |
| clean | Datos limpios, tipados y normalizados |
| gold | Modelo estrella optimizado |
| dwh | Capa final consumida por el backend |

## Esquema Estrella

### Fact table

| Tabla | Descripción | Grain |
|---|---|---|
| `dwh.fact_sales` | Tabla de hechos principal para analytics | 1 fila por item de orden: `order_id + order_item_id` |

### Dimensiones

| Tabla | Descripción |
|---|---|
| `dwh.dim_date` | Dimensión temporal para análisis por fecha |
| `dwh.dim_customer` | Dimensión de clientes |
| `dwh.dim_product` | Dimensión de productos |
| `dwh.dim_order` | Dimensión de órdenes |

El grain por item es clave porque permite KPIs consistentes, análisis por producto y agregaciones por orden sin perder precisión.

## Regla de pagos

El dataset original contiene pagos a nivel orden y items a nivel ítem. Para mantener el grain consistente, se implementó un prorrateo de `payment_value` proporcional al `item_price` de cada item.

## KPIs implementados

Los KPIs expuestos por la API se calculan sobre `dwh.fact_sales` y sus dimensiones relacionadas.

| KPI | Definición | Implementación |
|---|---|---|
| GMV | Valor bruto de ventas | `SUM(item_price)` |
| Revenue | Ingreso asignado a items | `SUM(payment_value_allocated)` |
| Orders | Número de órdenes únicas | `COUNT(DISTINCT order_id)` |
| AOV | Revenue promedio por orden | `Revenue / Orders` |
| Items per Order | Promedio de items por orden | `COUNT(order_item_id) / COUNT(DISTINCT order_id)` |
| Cancellation Rate | Tasa de cancelación | Órdenes canceladas sobre órdenes totales |
| On-Time Delivery Rate | Entregas a tiempo sobre entregas completadas | `is_delivered AND is_on_time` sobre órdenes entregadas |

### Filtros soportados

- `from` y `to` son obligatorios
- `orderStatus` es opcional
- `customerState` es opcional
- `productCategory` es opcional

### Parámetros adicionales

- `grain` en la tendencia de revenue: `day` o `week`
- `metric` en ranking de productos: `gmv` o `revenue`
- `limit` en ranking de productos: entre 1 y 50

## API Endpoints

| Endpoint | Descripción |
|---|---|
| `GET /health` | Estado del servicio |
| `GET /kpis` | KPIs agregados |
| `GET /trend/revenue` | Serie temporal de revenue |
| `GET /rankings/products` | Top productos |

### Ejemplo de uso

```bash
GET /kpis?from=2017-01-01&to=2018-12-31&orderStatus=delivered&customerState=SP
GET /trend/revenue?from=2017-01-01&to=2018-12-31&grain=week
GET /rankings/products?from=2017-01-01&to=2018-12-31&metric=revenue&limit=10
```

## Decisiones técnicas y tradeoffs

- Se eligió una arquitectura hexagonal en el backend para desacoplar reglas de negocio, acceso a datos y capa HTTP.
- La capa `dwh` concentra la lógica analítica para evitar cálculos complejos en el frontend y mantener consistencia entre KPIs y rankings.
- El prorrateo de pagos resuelve el desajuste natural entre pagos a nivel orden y facts a nivel item, a costa de agregar una regla de transformación adicional en el ETL.
- La API expone filtros simples y explícitos para facilitar el consumo desde el dashboard y mantener queries predecibles.
- El frontend consume la API directamente desde el navegador y depende de `NEXT_PUBLIC_API_URL`, lo que simplifica el despliegue pero hace importante configurar bien el entorno.
- Docker Compose permite levantar toda la solución con una sola orden, a costa de una configuración inicial algo más rígida que un entorno totalmente manual.

## Tests

El backend incluye pruebas unitarias para validaciones y funciones auxiliares.

```bash
cd backend
npm test
```

## Variables de entorno

### Backend

- `PORT` = puerto de la API, por defecto `3001`
- `DATABASE_URL` = cadena de conexión a PostgreSQL

### Frontend

- `NEXT_PUBLIC_API_URL` = URL pública del backend, por defecto `http://localhost:3000`