import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { HttpError } from "../business/errors";

// Valideert de body met een zod-schema en vervangt die door de opgeschoonde data.
export function validateBody(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
      throw new HttpError(400, "Ongeldige invoer", details);
    }
    req.body = result.data;
    next();
  };
}

// Zet een id uit de URL om naar een positief geheel getal.
export function parseId(value: unknown): number {
  const id = typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, "Ongeldig id");
  return id;
}

export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, "Route niet gevonden"));
}

// Zet elke fout om naar een JSON-antwoord met de juiste statuscode.
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "De body bevat geen geldige JSON" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Er ging iets mis op de server" });
}
