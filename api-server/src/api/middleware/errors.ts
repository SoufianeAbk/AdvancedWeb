import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../../business/errors";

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
  // De body-parser geeft zijn fouten zelf een 4xx-status, bv. 413 bij een te grote body.
  const { status } = error as { status?: number };
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: status === 413 ? "De body is te groot" : "De aanvraag kan niet verwerkt worden" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Er ging iets mis op de server" });
}
