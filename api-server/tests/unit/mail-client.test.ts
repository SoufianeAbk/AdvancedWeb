import { afterEach, describe, expect, it, vi } from "vitest";
import { getMail } from "../../src/business/mail-client";

const validMail = {
  id: 1,
  to: "lezer@mail.be",
  subject: "Boektip",
  status: "SENT",
  reference: "user:1",
  createdAt: "2026-12-01T10:00:00.000Z",
  sentAt: "2026-12-01T10:00:03.000Z",
};

function mockFetch(response: Response | Error): void {
  const implementation = response instanceof Error ? () => Promise.reject(response) : () => Promise.resolve(response);
  vi.stubGlobal("fetch", vi.fn(implementation));
}

describe("mail-client (fetch naar de externe mail-service)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stuurt de X-API-Key mee en strip onbekende velden uit het antwoord", async () => {
    mockFetch(Response.json({ ...validMail, interneData: "geheim" }));

    const mail = await getMail(1);

    expect(mail).toEqual(validMail);
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect(init?.headers).toMatchObject({ "X-API-Key": "test-admin-key" });
  });

  it("geeft 503 als de mail-service niet bereikbaar is", async () => {
    mockFetch(new TypeError("fetch failed"));

    await expect(getMail(1)).rejects.toMatchObject({ status: 503 });
  });

  it("geeft 504 als de mail-service te traag antwoordt", async () => {
    mockFetch(new DOMException("timeout", "TimeoutError"));

    await expect(getMail(1)).rejects.toMatchObject({ status: 504 });
  });

  it("geeft een 404 van de mail-service door", async () => {
    mockFetch(Response.json({ error: "Mail niet gevonden" }, { status: 404 }));

    await expect(getMail(1)).rejects.toMatchObject({ status: 404, message: "Mail niet gevonden" });
  });

  it("geeft 502 bij een serverfout of een antwoord dat niet aan het contract voldoet", async () => {
    mockFetch(Response.json({ error: "crash" }, { status: 500 }));
    await expect(getMail(1)).rejects.toMatchObject({ status: 502 });

    mockFetch(Response.json({ id: "geen-getal" }));
    await expect(getMail(1)).rejects.toMatchObject({ status: 502 });
  });
});
