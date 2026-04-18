import {
  AnalyticsFilters,
  AnalyticsRepository,
} from "../../domain/ports/AnalyticsRepository";

export class GetRevenueTrend {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async execute(filters: AnalyticsFilters, grain: "day" | "week") {
    return this.analyticsRepository.getRevenueTrend(filters, grain);
  }
}