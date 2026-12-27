import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { authenticate, requireRole } from "../../src/api/middleware/auth";
import { parseId, validateBody } from "../../src/api/middleware/validation";
import { bookSchema } from "../../src/api/schemas";
import { createToken } from "../../src/business/auth.service";

const res = {} as Response;

function fakeRequest(values: Partial<Request>): Request {
  return values as Request;
}

describe("middleware", () => {
  it("authenticate weigert een request zonder token met 401", () => {
    const next: NextFunction = vi.fn();

    expect(() => authenticate(fakeRequest({ headers: {} }), res, next)).toThrow(
      expect.objectContaining({ status: 401 }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it("authenticate zet de gebruiker uit een geldige token op de request", () => {
    const next: NextFunction = vi.fn();
    const token = createToken({ id: 3, name: "Lies", role: "USER" });
    const req = fakeRequest({ headers: { authorization: `Bearer ${token}` } });

    authenticate(req, res, next);

    expect(req.user).toEqual({ id: 3, name: "Lies", role: "USER" });
    expect(next).toHaveBeenCalled();
  });

  it("requireRole weigert een gewone gebruiker met 403 en laat een beheerder door", () => {
    const next: NextFunction = vi.fn();
    const adminOnly = requireRole("ADMIN");

    expect(() => adminOnly(fakeRequest({ user: { id: 1, name: "Jan", role: "USER" } }), res, next)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
    adminOnly(fakeRequest({ user: { id: 2, name: "Admin", role: "ADMIN" } }), res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("validateBody geeft 400 met details per ongeldig veld", () => {
    const req = fakeRequest({ body: { title: "", author: "X", year: 2000, isbn: "123" } });

    try {
      validateBody(bookSchema)(req, res, vi.fn());
      expect.fail("validateBody had een fout moeten gooien");
    } catch (error) {
      expect(error).toMatchObject({ status: 400 });
      const fields = (error as { details: { field: string }[] }).details.map((detail) => detail.field);
      expect(fields).toEqual(["title", "isbn"]);
    }
  });

  it("parseId aanvaardt enkel positieve gehele getallen", () => {
    expect(parseId("42")).toBe(42);
    expect(() => parseId("abc")).toThrow("Ongeldig id");
    expect(() => parseId("-1")).toThrow("Ongeldig id");
  });
});
