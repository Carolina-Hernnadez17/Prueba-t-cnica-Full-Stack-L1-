BEGIN;

-- =========================================================
-- 1) SCHEMAS
-- =========================================================
CREATE SCHEMA IF NOT EXISTS raw;
CREATE SCHEMA IF NOT EXISTS clean;
CREATE SCHEMA IF NOT EXISTS gold;
CREATE SCHEMA IF NOT EXISTS dwh;

-- =========================================================
-- 2) DROP TABLAS SI EXISTEN
-- =========================================================

-- DWH
DROP TABLE IF EXISTS dwh.fact_sales;
DROP TABLE IF EXISTS dwh.dim_date;
DROP TABLE IF EXISTS dwh.dim_customer;
DROP TABLE IF EXISTS dwh.dim_product;
DROP TABLE IF EXISTS dwh.dim_order;

-- GOLD
DROP TABLE IF EXISTS gold.fact_sales;
DROP TABLE IF EXISTS gold.dim_date;
DROP TABLE IF EXISTS gold.dim_customer;
DROP TABLE IF EXISTS gold.dim_product;
DROP TABLE IF EXISTS gold.dim_order;

-- CLEAN
DROP TABLE IF EXISTS clean.order_payments;
DROP TABLE IF EXISTS clean.products;
DROP TABLE IF EXISTS clean.customers;
DROP TABLE IF EXISTS clean.order_items;
DROP TABLE IF EXISTS clean.orders;

-- RAW
DROP TABLE IF EXISTS raw.order_payments;
DROP TABLE IF EXISTS raw.products;
DROP TABLE IF EXISTS raw.customers;
DROP TABLE IF EXISTS raw.order_items;
DROP TABLE IF EXISTS raw.orders;

-- =========================================================
-- 3) RAW TABLES
--    Reflejan los CSV casi tal cual
-- =========================================================

CREATE TABLE raw.orders (
  order_id TEXT,
  customer_id TEXT,
  order_status TEXT,
  order_purchase_timestamp TEXT,
  order_approved_at TEXT,
  order_delivered_carrier_date TEXT,
  order_delivered_customer_date TEXT,
  order_estimated_delivery_date TEXT
);

CREATE TABLE raw.order_items (
  order_id TEXT,
  order_item_id INT,
  product_id TEXT,
  seller_id TEXT,
  shipping_limit_date TEXT,
  price NUMERIC,
  freight_value NUMERIC
);

CREATE TABLE raw.customers (
  customer_id TEXT,
  customer_unique_id TEXT,
  customer_zip_code_prefix TEXT,
  customer_city TEXT,
  customer_state TEXT
);

CREATE TABLE raw.products (
  product_id TEXT,
  product_category_name TEXT,
  product_name_lenght INT,
  product_description_lenght INT,
  product_photos_qty INT,
  product_weight_g NUMERIC,
  product_length_cm NUMERIC,
  product_height_cm NUMERIC,
  product_width_cm NUMERIC
);

CREATE TABLE raw.order_payments (
  order_id TEXT,
  payment_sequential INT,
  payment_type TEXT,
  payment_installments INT,
  payment_value NUMERIC
);

-- =========================================================
-- 4) COPY DESDE CSV
--    Requiere que Docker monte ./data como /data
-- =========================================================

COPY raw.orders
FROM '/data/olist_orders_dataset.csv'
DELIMITER ','
CSV HEADER;

COPY raw.order_items
FROM '/data/olist_order_items_dataset.csv'
DELIMITER ','
CSV HEADER;

COPY raw.customers
FROM '/data/olist_customers_dataset.csv'
DELIMITER ','
CSV HEADER;

COPY raw.products
FROM '/data/olist_products_dataset.csv'
DELIMITER ','
CSV HEADER;

COPY raw.order_payments
FROM '/data/olist_order_payments_dataset.csv'
DELIMITER ','
CSV HEADER;

-- =========================================================
-- 5) CLEAN LAYER
--    Conversión de tipos, null handling, deduplicación básica
-- =========================================================

CREATE TABLE clean.orders AS
SELECT
  order_id,
  customer_id,
  order_status,
  NULLIF(order_purchase_timestamp, '')::timestamp AS purchase_timestamp,
  NULLIF(order_approved_at, '')::timestamp AS approved_at,
  NULLIF(order_delivered_carrier_date, '')::timestamp AS delivered_carrier_date,
  NULLIF(order_delivered_customer_date, '')::timestamp AS delivered_customer_date,
  NULLIF(order_estimated_delivery_date, '')::timestamp AS estimated_delivery_date
FROM raw.orders
WHERE order_id IS NOT NULL
  AND customer_id IS NOT NULL;

CREATE TABLE clean.order_items AS
SELECT
  order_id,
  order_item_id,
  product_id,
  seller_id,
  NULLIF(shipping_limit_date, '')::timestamp AS shipping_limit_date,
  price::numeric(12,2) AS price,
  freight_value::numeric(12,2) AS freight_value
FROM raw.order_items
WHERE order_id IS NOT NULL
  AND order_item_id IS NOT NULL
  AND product_id IS NOT NULL
  AND price IS NOT NULL;

CREATE TABLE clean.customers AS
SELECT DISTINCT
  customer_id,
  customer_unique_id,
  customer_zip_code_prefix,
  customer_city,
  customer_state
FROM raw.customers
WHERE customer_id IS NOT NULL;

CREATE TABLE clean.products AS
SELECT DISTINCT
  product_id,
  COALESCE(product_category_name, 'unknown') AS product_category_name
FROM raw.products
WHERE product_id IS NOT NULL;

-- Agrupamos pagos a nivel orden
CREATE TABLE clean.order_payments AS
SELECT
  order_id,
  SUM(payment_value)::numeric(12,2) AS order_payment_value
FROM raw.order_payments
WHERE order_id IS NOT NULL
GROUP BY order_id;

-- =========================================================
-- 6) GOLD DIMENSIONS
-- =========================================================

CREATE TABLE gold.dim_date AS
SELECT DISTINCT
  DATE(purchase_timestamp) AS date_key,
  EXTRACT(YEAR FROM purchase_timestamp)::int AS year,
  EXTRACT(MONTH FROM purchase_timestamp)::int AS month,
  EXTRACT(DAY FROM purchase_timestamp)::int AS day,
  EXTRACT(WEEK FROM purchase_timestamp)::int AS week,
  TO_CHAR(purchase_timestamp, 'YYYY-MM') AS year_month
FROM clean.orders
WHERE purchase_timestamp IS NOT NULL;

CREATE TABLE gold.dim_customer AS
SELECT DISTINCT
  customer_id,
  customer_city,
  customer_state
FROM clean.customers;

CREATE TABLE gold.dim_product AS
SELECT DISTINCT
  product_id,
  product_category_name
FROM clean.products;

CREATE TABLE gold.dim_order AS
SELECT DISTINCT
  order_id,
  order_status,
  purchase_timestamp,
  approved_at,
  delivered_carrier_date,
  delivered_customer_date,
  estimated_delivery_date
FROM clean.orders;

-- =========================================================
-- 7) GOLD FACT
--    Grain: 1 fila por item de orden (order_id + order_item_id)
--    Payment allocation: prorrateado por item_price
-- =========================================================

CREATE TABLE gold.fact_sales AS
WITH order_item_totals AS (
  SELECT
    order_id,
    SUM(price) AS order_items_total
  FROM clean.order_items
  GROUP BY order_id
)
SELECT
  oi.order_id,
  oi.order_item_id,
  oi.product_id,
  o.customer_id,
  DATE(o.purchase_timestamp) AS date_key,

  oi.price::numeric(12,2) AS item_price,
  oi.freight_value::numeric(12,2) AS freight_value,

  COALESCE(
    CASE
      WHEN oit.order_items_total > 0 THEN
        (op.order_payment_value * (oi.price / oit.order_items_total))::numeric(12,2)
      ELSE 0
    END,
    0
  ) AS payment_value_allocated,

  CASE
    WHEN o.order_status = 'delivered' THEN TRUE
    ELSE FALSE
  END AS is_delivered,

  CASE
    WHEN o.order_status IN ('canceled', 'unavailable') THEN TRUE
    ELSE FALSE
  END AS is_canceled,

  CASE
    WHEN o.delivered_customer_date IS NOT NULL
         AND o.estimated_delivery_date IS NOT NULL
         AND o.delivered_customer_date <= o.estimated_delivery_date
    THEN TRUE
    ELSE FALSE
  END AS is_on_time

FROM clean.order_items oi
JOIN clean.orders o
  ON oi.order_id = o.order_id
LEFT JOIN clean.order_payments op
  ON oi.order_id = op.order_id
LEFT JOIN order_item_totals oit
  ON oi.order_id = oit.order_id;

-- =========================================================
-- 8) DWH LAYER
--    El backend debe consultar desde aquí
-- =========================================================

CREATE TABLE dwh.dim_date AS
SELECT * FROM gold.dim_date;

CREATE TABLE dwh.dim_customer AS
SELECT * FROM gold.dim_customer;

CREATE TABLE dwh.dim_product AS
SELECT * FROM gold.dim_product;

CREATE TABLE dwh.dim_order AS
SELECT * FROM gold.dim_order;

CREATE TABLE dwh.fact_sales AS
SELECT * FROM gold.fact_sales;

-- =========================================================
-- 9) ÍNDICES BÁSICOS PARA CONSULTAS DEL API
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_dwh_fact_sales_date_key
  ON dwh.fact_sales (date_key);

CREATE INDEX IF NOT EXISTS idx_dwh_fact_sales_order_id
  ON dwh.fact_sales (order_id);

CREATE INDEX IF NOT EXISTS idx_dwh_fact_sales_product_id
  ON dwh.fact_sales (product_id);

CREATE INDEX IF NOT EXISTS idx_dwh_fact_sales_customer_id
  ON dwh.fact_sales (customer_id);

CREATE INDEX IF NOT EXISTS idx_dwh_dim_order_order_id
  ON dwh.dim_order (order_id);

CREATE INDEX IF NOT EXISTS idx_dwh_dim_customer_customer_id
  ON dwh.dim_customer (customer_id);

CREATE INDEX IF NOT EXISTS idx_dwh_dim_product_product_id
  ON dwh.dim_product (product_id);

COMMIT;