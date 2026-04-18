import {
  AnalyticsFilters,
  AnalyticsRepository,
} from "../../domain/ports/AnalyticsRepository";

export class GetTopProducts {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async execute(
    filters: AnalyticsFilters,
    metric: "gmv" | "revenue",
    limit: number
  ) {
    return this.analyticsRepository.getTopProducts(filters, metric, limit);
  }
}