export type AnalyticsFilters = {
  from: string;
  to: string;
  orderStatus?: string;
  customerState?: string;
  productCategory?: string;
};

export type KpisResult = {
  gmv: number;
  revenue: number;
  orders: number;
  aov: number;
  itemsPerOrder: number;
  cancellationRate: number;
  onTimeDeliveryRate: number;
};

export type RevenueTrendItem = {
  period: string;
  revenue: number;
  orders: number;
};

export type TopProductItem = {
  productId: string;
  productCategoryName: string;
  value: number;
};

export interface AnalyticsRepository {
  getKpis(filters: AnalyticsFilters): Promise<KpisResult>;
  getRevenueTrend(
    filters: AnalyticsFilters,
    grain: "day" | "week"
  ): Promise<RevenueTrendItem[]>;
  getTopProducts(
    filters: AnalyticsFilters,
    metric: "gmv" | "revenue",
    limit: number
  ): Promise<TopProductItem[]>;
}