import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { ensureAdmin } from "../../src/business/auth.service";

// Integratietest: echte routes, middleware, businesslaag en test-database samen.
const app = createApp();
const admin = { email: "admin@test.be", password: "AdminTest1" };
const user = { name: "Testgebruiker", email: "gebruiker@test.be", password: "Wachtwoord1" };
const book = { title: "Dune", author: "Frank Herbert", year: 1965, isbn: "9780441172719" };

let userToken: string;
let adminToken: string;

beforeAll(async () => {
  await ensureAdmin(admin.email, admin.password);
  const response = await request(app).post("/api/auth/login").send(admin);
  adminToken = response.body.token;
});

describe("POST /api/auth/register en /api/auth/login", () => {
  it("registreert een gebruiker zonder het wachtwoord terug te sturen", async () => {
    const response = await request(app).post("/api/auth/register").send(user);

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({ id: expect.any(Number), name: user.name, email: user.email, role: "USER" });
    expect(response.body.user).not.toHaveProperty("password");
    expect(response.body.token).toEqual(expect.any(String));
  });

  it("weigert een dubbel e-mailadres (409) en ongeldige invoer (400)", async () => {
    const duplicate = await request(app).post("/api/auth/register").send(user);
    const invalid = await request(app).post("/api/auth/register").send({ name: "X", email: "geen-mail", password: "kort" });

    expect(duplicate.status).toBe(409);
    expect(invalid.status).toBe(400);
    expect(invalid.body.details).toHaveLength(3);
  });

  it("geeft bij twee gelijktijdige registraties één 201 en één 409", async () => {
    const twin = { ...user, email: "tweemaal@test.be" };
    const responses = await Promise.all([1, 2].map(() => request(app).post("/api/auth/register").send(twin)));

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it("logt in met juiste gegevens en weigert een fout wachtwoord", async () => {
    const ok = await request(app).post("/api/auth/login").send({ email: user.email, password: user.password });
    const wrong = await request(app).post("/api/auth/login").send({ email: user.email, password: "fout-wachtwoord" });

    expect(ok.status).toBe(200);
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({ error: "Ongeldig e-mailadres of wachtwoord" });
    userToken = ok.body.token;
  });
});

describe("GET /api/auth/me", () => {
  it("geeft het profiel voor een ingelogde gebruiker en 401 zonder token", async () => {
    const withToken = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${userToken}`);
    const withoutToken = await request(app).get("/api/auth/me");

    expect(withToken.status).toBe(200);
    expect(withToken.body.email).toBe(user.email);
    expect(withoutToken.status).toBe(401);
  });
});

describe("/api/books", () => {
  it("laat enkel een beheerder een boek toevoegen", async () => {
    const asGuest = await request(app).post("/api/books").send(book);
    const asUser = await request(app).post("/api/books").set("Authorization", `Bearer ${userToken}`).send(book);

    expect(asGuest.status).toBe(401);
    expect(asUser.status).toBe(403);
  });

  it("doorloopt toevoegen, lezen, wijzigen en verwijderen als beheerder", async () => {
    const auth = `Bearer ${adminToken}`;

    const created = await request(app).post("/api/books").set("Authorization", auth).send(book);
    expect(created.status).toBe(201);
    expect(created.body).not.toHaveProperty("createdAt");

    const list = await request(app).get("/api/books?search=dune");
    expect(list.status).toBe(200);
    expect(list.body).toEqual([expect.objectContaining({ id: created.body.id, title: "Dune" })]);

    const updated = await request(app)
      .put(`/api/books/${created.body.id}`)
      .set("Authorization", auth)
      .send({ ...book, title: "Dune (herdruk)" });
    expect(updated.status).toBe(200);
    expect(updated.body.title).toBe("Dune (herdruk)");

    const deleted = await request(app).delete(`/api/books/${created.body.id}`).set("Authorization", auth);
    expect(deleted.status).toBe(204);

    const afterDelete = await request(app).get(`/api/books/${created.body.id}`);
    expect(afterDelete.status).toBe(404);
  });

  it("geeft 400 bij een ongeldig id of ongeldige JSON", async () => {
    const badId = await request(app).get("/api/books/abc");
    const hugeId = await request(app).get("/api/books/1e30");
    const badJson = await request(app)
      .post("/api/books")
      .set("Authorization", `Bearer ${adminToken}`)
      .set("Content-Type", "application/json")
      .send("{kapot");

    expect(badId.status).toBe(400);
    expect(hugeId.status).toBe(400);
    expect(badJson.status).toBe(400);
  });

  it("geeft 413 bij een te grote body", async () => {
    const response = await request(app)
      .post("/api/books")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ...book, description: "x".repeat(200_000) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ error: "De body is te groot" });
  });
});

describe("POST /api/reviews", () => {
  it("weigert een recensie voor een onbestaand boek met 404", async () => {
    const response = await request(app)
      .post("/api/reviews")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ bookId: 999999, rating: 4, comment: "Bestaat niet" });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: "Boek niet gevonden" });
  });
});
