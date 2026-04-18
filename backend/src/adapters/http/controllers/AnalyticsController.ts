import { Request, Response } from "express";
import { GetKpis } from "../../../application/use-cases/GetKpis";
import { GetRevenueTrend } from "../../../application/use-cases/GetRevenueTrend";
import { GetTopProducts } from "../../../application/use-cases/GetTopProducts";
import {
  filtersSchema,
  grainSchema,
  metricSchema,
  parseLimit,
} from "../../../shared/validators";

export class AnalyticsController {
  constructor(
    private readonly getKpisUseCase: GetKpis,
    private readonly getRevenueTrendUseCase: GetRevenueTrend,
    private readonly getTopProductsUseCase: GetTopProducts
  ) {}

  health = async (_req: Request, res: Response) => {
    res.json({ ok: true, message: "API running" });
  };

  getKpis = async (req: Request, res: Response) => {
    try {
      const filters = filtersSchema.parse(req.query);
      const result = await this.getKpisUseCase.execute(filters);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message ?? "Invalid request" });
    }
  };

  getRevenueTrend = async (req: Request, res: Response) => {
    try {
      const filters = filtersSchema.parse(req.query);
      const grain = grainSchema.parse(req.query.grain ?? "day");
      const result = await this.getRevenueTrendUseCase.execute(filters, grain);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message ?? "Invalid request" });
    }
  };

  getTopProducts = async (req: Request, res: Response) => {
    try {
      const filters = filtersSchema.parse(req.query);
      const metric = metricSchema.parse(req.query.metric ?? "gmv");
      const limit = parseLimit(req.query.limit);

      const result = await this.getTopProductsUseCase.execute(
        filters,
        metric,
        limit
      );

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ message: error.message ?? "Invalid request" });
    }
  };
}