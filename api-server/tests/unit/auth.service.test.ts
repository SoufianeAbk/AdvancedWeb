import { describe, expect, it } from "vitest";
import { createToken, toPublicUser, verifyToken } from "../../src/business/auth.service";
import { HttpError } from "../../src/business/errors";

describe("auth.service", () => {
  it("strip het wachtwoord en de aanmaakdatum uit een gebruiker", () => {
    const user = {
      id: 1,
      name: "Jan",
      email: "jan@mail.be",
      password: "geheime-hash",
      role: "USER" as const,
      createdAt: new Date(),
    };

    expect(toPublicUser(user)).toEqual({ id: 1, name: "Jan", email: "jan@mail.be", role: "USER" });
  });

  it("maakt een JWT aan die opnieuw gelezen kan worden", () => {
    const token = createToken({ id: 7, name: "An", role: "ADMIN" });

    expect(verifyToken(token)).toEqual({ id: 7, name: "An", role: "ADMIN" });
  });

  it("weigert een gemanipuleerde token met status 401", () => {
    const token = createToken({ id: 7, name: "An", role: "USER" });
    const tampered = `${token.slice(0, -2)}xx`;

    expect(() => verifyToken(tampered)).toThrow(HttpError);
    expect(() => verifyToken(tampered)).toThrow("Ongeldige of verlopen token");
  });
});
