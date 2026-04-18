import { Router } from "express";
import { PostgresAnalyticsRepository } from "../../../infrastructure/repositories/PostgresAnalyticsRepository";
import { GetKpis } from "../../../application/use-cases/GetKpis";
import { GetRevenueTrend } from "../../../application/use-cases/GetRevenueTrend";
import { GetTopProducts } from "../../../application/use-cases/GetTopProducts";
import { AnalyticsController } from "../controllers/AnalyticsController";

const router = Router();

const repository = new PostgresAnalyticsRepository();

const controller = new AnalyticsController(
  new GetKpis(repository),
  new GetRevenueTrend(repository),
  new GetTopProducts(repository)
);

router.get("/health", controller.health);
router.get("/kpis", controller.getKpis);
router.get("/trend/revenue", controller.getRevenueTrend);
router.get("/rankings/products", controller.getTopProducts);

export default router;