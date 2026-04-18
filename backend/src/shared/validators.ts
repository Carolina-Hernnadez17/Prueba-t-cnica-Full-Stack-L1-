import { z } from "zod";

export const filtersSchema = z
  .object({
    from: z.string().min(1, "from es requerido"),
    to: z.string().min(1, "to es requerido"),
    orderStatus: z.string().optional(),
    customerState: z.string().optional(),
    productCategory: z.string().optional(),
  })
  .refine((data) => data.from <= data.to, {
    message: "from no puede ser mayor que to",
    path: ["from"],
  });

export const grainSchema = z.enum(["day", "week"]);
export const metricSchema = z.enum(["gmv", "revenue"]);

export function parseLimit(value: unknown): number {
  const parsed = Number(value ?? 10);

  if (Number.isNaN(parsed) || parsed <= 0 || parsed > 50) {
    throw new Error("limit debe ser un número entre 1 y 50");
  }

  return parsed;
}