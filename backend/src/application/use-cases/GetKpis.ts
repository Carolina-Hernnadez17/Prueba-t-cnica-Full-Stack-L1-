import {
  AnalyticsFilters,
  AnalyticsRepository,
} from "../../domain/ports/AnalyticsRepository";

export class GetKpis {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  async execute(filters: AnalyticsFilters) {
    return this.analyticsRepository.getKpis(filters);
  }
}