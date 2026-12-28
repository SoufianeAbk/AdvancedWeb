import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  apiKeyContract,
  createdApiKeyContract,
  errorContract,
  mailContract,
} from "../../api-server/src/business/mail-contract";
import { createApp } from "../src/app";
import { ensureAdminKey } from "../src/business/api-key.service";
import { config } from "../src/config";

// Contracttest: controleert dat de mail-service antwoordt zoals de API-server verwacht.
// Het contract (zod-schema's) is dat van de API-server, de consument van deze service.
vi.mock("../src/events/publisher", () => ({ publishEvent: vi.fn() }));

const app = createApp();
const adminKey = config.adminApiKey;
const newMail = { to: "lezer@mail.be", subject: "Boektip", body: "Lees dit boek!", reference: "user:1" };

beforeAll(async () => {
  await ensureAdminKey(adminKey);
});

// Vraagt de status op tot de achtergrondtaak klaar is.
async function waitUntilProcessed(id: number) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const response = await request(app).get(`/mails/${id}`).set("X-API-Key", adminKey);
    if (response.body.status !== "QUEUED") return response;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`Mail ${id} werd niet verwerkt`);
}

describe("contract mail-service ↔ API-server", () => {
  it("POST /mails antwoordt 202 met een mail volgens het contract", async () => {
    const response = await request(app).post("/mails").set("X-API-Key", adminKey).send(newMail);

    expect(response.status).toBe(202);
    expect(mailContract.parse(response.body)).toMatchObject({ status: "QUEUED", reference: "user:1" });
    expect(response.body).not.toHaveProperty("body");
  });

  it("GET /mails/:id volgt het contract en de mail wordt op de achtergrond verstuurd", async () => {
    const created = await request(app).post("/mails").set("X-API-Key", adminKey).send(newMail);
    const failed = await request(app).post("/mails").set("X-API-Key", adminKey).send({ ...newMail, to: "x@fail.test" });

    const sent = await waitUntilProcessed(created.body.id);
    expect(sent.status).toBe(200);
    expect(mailContract.parse(sent.body)).toMatchObject({ status: "SENT", sentAt: expect.any(String) });
    expect((await waitUntilProcessed(failed.body.id)).body.status).toBe("FAILED");
  });

  it("GET /mails?reference= geeft een lijst volgens het contract", async () => {
    const response = await request(app).get("/mails?reference=user:1").set("X-API-Key", adminKey);

    expect(response.status).toBe(200);
    const mails = mailContract.array().parse(response.body);
    expect(mails.every((mail) => mail.reference === "user:1")).toBe(true);
  });

  it("geeft fouten als { error } met de juiste statuscode", async () => {
    const withoutKey = await request(app).post("/mails").send(newMail);
    const wrongKey = await request(app).get("/mails").set("X-API-Key", "bestaat-niet");
    const invalid = await request(app).post("/mails").set("X-API-Key", adminKey).send({ to: "geen-mail" });
    const missing = await request(app).get("/mails/999999").set("X-API-Key", adminKey);

    expect([withoutKey.status, wrongKey.status, invalid.status, missing.status]).toEqual([401, 401, 400, 404]);
    for (const response of [withoutKey, wrongKey, invalid, missing]) {
      errorContract.parse(response.body);
    }
  });

  it("beheert API-keys volgens het contract en weigert beheer met een gewone key", async () => {
    const created = await request(app).post("/keys").set("X-API-Key", adminKey).send({ name: "Partner" });
    expect(created.status).toBe(201);
    const key = createdApiKeyContract.parse(created.body);

    const list = await request(app).get("/keys").set("X-API-Key", adminKey);
    expect(apiKeyContract.array().parse(list.body).map((item) => item.id)).toContain(key.id);
    expect(list.body[0]).not.toHaveProperty("keyHash");

    // Een gewone key mag mails versturen, maar geen keys beheren en geen reference kiezen.
    const partnerMail = { ...newMail, reference: undefined };
    const mailWithPartnerKey = await request(app).post("/mails").set("X-API-Key", key.key).send(partnerMail);
    const withReference = await request(app).post("/mails").set("X-API-Key", key.key).send(newMail);
    const keysWithPartnerKey = await request(app).get("/keys").set("X-API-Key", key.key);
    expect(mailWithPartnerKey.status).toBe(202);
    expect(withReference.status).toBe(403);
    errorContract.parse(withReference.body);
    expect(keysWithPartnerKey.status).toBe(403);

    // Na het intrekken werkt de key niet meer.
    const revoked = await request(app).delete(`/keys/${key.id}`).set("X-API-Key", adminKey);
    const afterRevoke = await request(app).get("/mails").set("X-API-Key", key.key);
    expect(revoked.status).toBe(204);
    expect(afterRevoke.status).toBe(401);
  });
});
