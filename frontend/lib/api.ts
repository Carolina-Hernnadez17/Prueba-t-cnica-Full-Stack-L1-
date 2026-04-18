const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export async function fetchKpis(params: Record<string, string>) {
  const searchParams = new URLSearchParams(params);
  const response = await fetch(`${API_BASE_URL}/kpis?${searchParams.toString()}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Error al cargar KPIs");
  }

  return response.json();
}

export async function fetchRevenueTrend(params: Record<string, string>) {
  const searchParams = new URLSearchParams(params);
  const response = await fetch(
    `${API_BASE_URL}/trend/revenue?${searchParams.toString()}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Error al cargar tendencia");
  }

  return response.json();
}

export async function fetchTopProducts(params: Record<string, string>) {
  const searchParams = new URLSearchParams(params);
  const response = await fetch(
    `${API_BASE_URL}/rankings/products?${searchParams.toString()}`,
    { cache: "no-store" }
  );

  if (!response.ok) {
    throw new Error("Error al cargar ranking");
  }

  return response.json();
}