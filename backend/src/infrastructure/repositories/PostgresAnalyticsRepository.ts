import {
  AnalyticsFilters,
  AnalyticsRepository,
  KpisResult,
  RevenueTrendItem,
  TopProductItem,
} from "../../domain/ports/AnalyticsRepository";
import { pool } from "../db/pg";

export class PostgresAnalyticsRepository implements AnalyticsRepository {
  private buildWhere(filters: AnalyticsFilters) {
    const conditions: string[] = [
      "fs.date_key BETWEEN $1::date AND $2::date",
    ];
    const values: Array<string> = [filters.from, filters.to];
    let index = 3;

    if (filters.orderStatus) {
      conditions.push(`o.order_status = $${index++}`);
      values.push(filters.orderStatus);
    }

    if (filters.customerState) {
      conditions.push(`c.customer_state = $${index++}`);
      values.push(filters.customerState);
    }

    if (filters.productCategory) {
      conditions.push(`p.product_category_name = $${index++}`);
      values.push(filters.productCategory);
    }

    return {
      whereClause: `WHERE ${conditions.join(" AND ")}`,
      values,
    };
  }

  async getKpis(filters: AnalyticsFilters): Promise<KpisResult> {
    const { whereClause, values } = this.buildWhere(filters);

    const query = `
      SELECT
        COALESCE(SUM(fs.item_price), 0) AS gmv,
        COALESCE(SUM(fs.payment_value_allocated), 0) AS revenue,
        COUNT(DISTINCT fs.order_id) AS orders,
        CASE
          WHEN COUNT(DISTINCT fs.order_id) = 0 THEN 0
          ELSE COALESCE(SUM(fs.payment_value_allocated), 0) / COUNT(DISTINCT fs.order_id)
        END AS aov,
        CASE
          WHEN COUNT(DISTINCT fs.order_id) = 0 THEN 0
          ELSE COUNT(fs.order_item_id)::numeric / COUNT(DISTINCT fs.order_id)
        END AS items_per_order,
        CASE
          WHEN COUNT(DISTINCT fs.order_id) = 0 THEN 0
          ELSE COUNT(DISTINCT CASE WHEN fs.is_canceled THEN fs.order_id END)::numeric
               / COUNT(DISTINCT fs.order_id)
        END AS cancellation_rate,
        CASE
          WHEN COUNT(*) FILTER (WHERE fs.is_delivered) = 0 THEN 0
          ELSE COUNT(*) FILTER (WHERE fs.is_delivered AND fs.is_on_time)::numeric
               / COUNT(*) FILTER (WHERE fs.is_delivered)
        END AS on_time_delivery_rate
      FROM dwh.fact_sales fs
      JOIN dwh.dim_order o ON fs.order_id = o.order_id
      JOIN dwh.dim_customer c ON fs.customer_id = c.customer_id
      JOIN dwh.dim_product p ON fs.product_id = p.product_id
      ${whereClause};
    `;

    const result = await pool.query(query, values);
    const row = result.rows[0];

    return {
      gmv: Number(row.gmv),
      revenue: Number(row.revenue),
      orders: Number(row.orders),
      aov: Number(row.aov),
      itemsPerOrder: Number(row.items_per_order),
      cancellationRate: Number(row.cancellation_rate),
      onTimeDeliveryRate: Number(row.on_time_delivery_rate),
    };
  }

  async getRevenueTrend(
    filters: AnalyticsFilters,
    grain: "day" | "week"
  ): Promise<RevenueTrendItem[]> {
    const { whereClause, values } = this.buildWhere(filters);

    const periodExpr =
      grain === "week"
        ? `TO_CHAR(DATE_TRUNC('week', fs.date_key), 'YYYY-MM-DD')`
        : `TO_CHAR(fs.date_key, 'YYYY-MM-DD')`;

    const query = `
      SELECT
        ${periodExpr} AS period,
        COALESCE(SUM(fs.payment_value_allocated), 0) AS revenue,
        COUNT(DISTINCT fs.order_id) AS orders
      FROM dwh.fact_sales fs
      JOIN dwh.dim_order o ON fs.order_id = o.order_id
      JOIN dwh.dim_customer c ON fs.customer_id = c.customer_id
      JOIN dwh.dim_product p ON fs.product_id = p.product_id
      ${whereClause}
      GROUP BY period
      ORDER BY period;
    `;

    const result = await pool.query(query, values);

    return result.rows.map((row) => ({
      period: row.period,
      revenue: Number(row.revenue),
      orders: Number(row.orders),
    }));
  }

  async getTopProducts(
    filters: AnalyticsFilters,
    metric: "gmv" | "revenue",
    limit: number
  ): Promise<TopProductItem[]> {
    const { whereClause, values } = this.buildWhere(filters);

    const metricExpr =
      metric === "revenue"
        ? "COALESCE(SUM(fs.payment_value_allocated), 0)"
        : "COALESCE(SUM(fs.item_price), 0)";

    const query = `
      SELECT
        fs.product_id,
        p.product_category_name,
        ${metricExpr} AS value
      FROM dwh.fact_sales fs
      JOIN dwh.dim_order o ON fs.order_id = o.order_id
      JOIN dwh.dim_customer c ON fs.customer_id = c.customer_id
      JOIN dwh.dim_product p ON fs.product_id = p.product_id
      ${whereClause}
      GROUP BY fs.product_id, p.product_category_name
      ORDER BY value DESC
      LIMIT ${limit};
    `;

    const result = await pool.query(query, values);

    return result.rows.map((row) => ({
      productId: row.product_id,
      productCategoryName: row.product_category_name,
      value: Number(row.value),
    }));
  }
}