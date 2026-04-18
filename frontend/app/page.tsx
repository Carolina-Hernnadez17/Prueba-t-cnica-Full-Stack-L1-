"use client";

import { useEffect, useState } from "react";
import { fetchKpis, fetchRevenueTrend, fetchTopProducts } from "../lib/api";

type Kpis = {
  gmv: number;
  revenue: number;
  orders: number;
  aov: number;
  itemsPerOrder: number;
  cancellationRate: number;
  onTimeDeliveryRate: number;
};

type TrendItem = {
  period: string;
  revenue: number;
  orders: number;
};

type TopProduct = {
  productId: string;
  productCategoryName: string;
  value: number;
};

export default function HomePage() {
  const [from, setFrom] = useState("2017-01-01");
  const [to, setTo] = useState("2018-12-31");
  const [orderStatus, setOrderStatus] = useState("");
  const [customerState, setCustomerState] = useState("");
  const [metric, setMetric] = useState<"gmv" | "revenue">("gmv");
  const [grain, setGrain] = useState<"day" | "week">("day");

  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [trend, setTrend] = useState<TrendItem[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const commonParams: Record<string, string> = {
        from,
        to,
      };

      if (orderStatus) commonParams.orderStatus = orderStatus;
      if (customerState) commonParams.customerState = customerState;

      const [kpisData, trendData, topProductsData] = await Promise.all([
        fetchKpis(commonParams),
        fetchRevenueTrend({ ...commonParams, grain }),
        fetchTopProducts({ ...commonParams, metric, limit: "10" }),
      ]);

      setKpis(kpisData);
      setTrend(trendData);
      setTopProducts(topProductsData);
    } catch (err: any) {
      setError(err.message || "Error cargando dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  return (
    <main
      style={{
        padding: 24,
        background: "#f8fafc",
        minHeight: "100vh",
        color: "#0f172a",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h1 style={{ marginBottom: 20 }}>Dashboard Comercial</h1>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          gap: 12,
          marginBottom: 24,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div>
          <label>From</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label>To</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div>
          <label>Order Status</label>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            style={inputStyle}
          >
            <option value="">Todos</option>
            <option value="delivered">delivered</option>
            <option value="shipped">shipped</option>
            <option value="canceled">canceled</option>
            <option value="unavailable">unavailable</option>
            <option value="processing">processing</option>
            <option value="invoiced">invoiced</option>
          </select>
        </div>

        <div>
          <label>Customer State</label>
          <input
            type="text"
            placeholder="Ej. SP"
            value={customerState}
            onChange={(e) => setCustomerState(e.target.value)}
            style={inputStyle}
          />
        </div>

        <div style={{ display: "flex", alignItems: "end" }}>
          <button onClick={loadData} style={buttonStyle}>
            {loading ? "Cargando..." : "Aplicar filtros"}
          </button>
        </div>
      </section>

      {error && (
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 8,
            background: "#fee2e2",
            color: "#991b1b",
          }}
        >
          {error}
        </div>
      )}

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 16,
        }}
      >
        <Card title="GMV" value={kpis?.gmv ?? 0} />
        <Card title="Revenue" value={kpis?.revenue ?? 0} />
        <Card title="Orders" value={kpis?.orders ?? 0} />
        <Card title="AOV" value={kpis?.aov ?? 0} />
        <Card title="Items / Order" value={kpis?.itemsPerOrder ?? 0} />
        <Card title="Cancel Rate" value={kpis?.cancellationRate ?? 0} />
        <Card title="On-Time Rate" value={kpis?.onTimeDeliveryRate ?? 0} />
      </section>

      <section
        style={{
          marginTop: 32,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0 }}>Revenue Trend</h2>

          <select
            value={grain}
            onChange={(e) => setGrain(e.target.value as "day" | "week")}
            style={{ ...inputStyle, width: 140 }}
          >
            <option value="day">day</option>
            <option value="week">week</option>
          </select>
        </div>

        <SimpleBarChart data={trend} />
      </section>

      <section
        style={{
          marginTop: 32,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0 }}>Top Products</h2>

          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as "gmv" | "revenue")}
            style={{ ...inputStyle, width: 160 }}
          >
            <option value="gmv">GMV</option>
            <option value="revenue">Revenue</option>
          </select>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={thStyle}>Product ID</th>
              <th style={thStyle}>Category</th>
              <th style={thStyle}>Value</th>
            </tr>
          </thead>
          <tbody>
            {topProducts.map((item) => (
              <tr key={item.productId}>
                <td style={tdStyle}>{item.productId}</td>
                <td style={tdStyle}>{item.productCategoryName}</td>
                <td style={tdStyle}>{item.value.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function Card({ title, value }: { title: string; value: number }) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 16,
        background: "#ffffff",
      }}
    >
      <h3 style={{ marginBottom: 8, color: "#475569" }}>{title}</h3>
      <p style={{ fontSize: 24, fontWeight: "bold", margin: 0, color: "#0f172a" }}>
        {value.toFixed(2)}
      </p>
    </div>
  );
}

function SimpleBarChart({ data }: { data: TrendItem[] }) {
  if (!data.length) {
    return <p>No hay datos para mostrar.</p>;
  }

  const preview = data.slice(-20);
  const maxRevenue = Math.max(...preview.map((item) => item.revenue), 1);

  return (
    <div style={{ display: "flex", alignItems: "end", gap: 8, height: 260, overflowX: "auto" }}>
      {preview.map((item) => {
        const height = (item.revenue / maxRevenue) * 200;

        return (
          <div
            key={item.period}
            style={{
              minWidth: 36,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div
              title={`${item.period} - ${item.revenue.toFixed(2)}`}
              style={{
                width: 28,
                height,
                background: "#2563eb",
                borderRadius: 6,
              }}
            />
            <span style={{ fontSize: 10, color: "#475569", writingMode: "vertical-rl" }}>
              {item.period}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  marginTop: 6,
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#0f172a",
};

const buttonStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 8,
  border: "none",
  background: "#2563eb",
  color: "#ffffff",
  cursor: "pointer",
  fontWeight: 600,
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "10px",
  borderBottom: "1px solid #e2e8f0",
};

const tdStyle: React.CSSProperties = {
  padding: "10px",
  borderBottom: "1px solid #f1f5f9",
};