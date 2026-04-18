import { filtersSchema, grainSchema, metricSchema, parseLimit } from "./validators";

describe("validators", () => {
  test("filters válidos", () => {
    const result = filtersSchema.parse({
      from: "2017-01-01",
      to: "2018-12-31",
    });

    expect(result.from).toBe("2017-01-01");
  });

  test("grain inválido falla", () => {
    expect(() => grainSchema.parse("month")).toThrow();
  });

  test("limit inválido falla", () => {
    expect(() => parseLimit(0)).toThrow();
  });

  test("metric válido", () => {
    const result = metricSchema.parse("gmv");
    expect(result).toBe("gmv");
  });
});