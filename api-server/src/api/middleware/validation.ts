import type { NextFunction, Request, Response } from "express";
import type { z } from "zod";
import { HttpError } from "../../business/errors";

// Valideert de body met een zod-schema en vervangt die door de opgeschoonde data.
export function validateBody(schema: z.ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new HttpError(400, "Ongeldige invoer", details);
    }
    req.body = result.data;
    next();
  };
}

// Zet een id uit de URL om naar een positief geheel getal.
export function parseId(value: unknown): number {
  const id = typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, "Ongeldig id");
  return id;
}
