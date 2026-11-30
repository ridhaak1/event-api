import { describe, it, expect, afterAll } from "vitest";
import { buildApp } from "./app.js";

const app = buildApp();
afterAll(() => app.close());

describe("POST /activities", () => {
  it("weigert ongeldige input met 400 en een duidelijke boodschap", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/activities",
      payload: { title: "" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().details).toContainEqual({
      field: "title",
      message: "Titel is verplicht",
    });
  });
});