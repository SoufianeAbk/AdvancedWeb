import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { config } from "../src/config";

// De reviews-service vertrouwt de X-User-headers enkel als de request van de API Gateway komt.
vi.mock("../src/events/publisher", () => ({ publishEvent: vi.fn() }));

const app = createApp();
const forgedAdmin = { "X-User-Id": "1", "X-User-Name": "hacker", "X-User-Role": "ADMIN" };

describe("gateway-sleutel van de reviews-service", () => {
  it("weigert een rechtstreekse request met zelfgekozen headers met 401", async () => {
    const withoutKey = await request(app).post("/reviews").set(forgedAdmin).send({ bookId: 1, rating: 5, comment: "Vals" });
    const wrongKey = await request(app).delete("/reviews/1").set(forgedAdmin).set("X-Gateway-Key", "fout");

    expect(withoutKey.status).toBe(401);
    expect(wrongKey.status).toBe(401);
  });

  it("aanvaardt de gateway-sleutel en laat de health check open", async () => {
    const list = await request(app).get("/reviews").set("X-Gateway-Key", config.gatewayKey);
    const health = await request(app).get("/health");

    expect(list.status).toBe(200);
    expect(health.status).toBe(200);
  });
});
