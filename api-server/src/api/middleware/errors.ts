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
  console.error(error);
  res.status(500).json({ error: "Er ging iets mis op de server" });
}
