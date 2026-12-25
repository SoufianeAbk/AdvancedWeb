import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { authenticateApiKey } from "../business/api-key.service";
import { HttpError } from "../business/errors";
import type { ApiKey } from "../generated/prisma/client";

declare global {
  namespace Express {
    interface Request {
      apiKey?: ApiKey;
    }
  }
}

// Elke request naar de mail-service moet een geldige X-API-Key header bevatten.
export async function requireApiKey(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const key = req.header("x-api-key");
  if (!key) throw new HttpError(401, "De header X-API-Key ontbreekt");
  req.apiKey = await authenticateApiKey(key);
  next();
}

// Het beheer van API-keys mag enkel met een admin-key.
export function requireAdminKey(req: Request, _res: Response, next: NextFunction): void {
  if (!req.apiKey?.isAdmin) throw new HttpError(403, "Hiervoor is een admin-API-key nodig");
  next();
}

export function currentKey(req: Request): ApiKey {
  if (!req.apiKey) throw new HttpError(401, "De header X-API-Key ontbreekt");
  return req.apiKey;
}

// Limiet per API-key zodat één klant de service niet kan overbelasten.
// Admin-keys (zoals die van de API Gateway) zijn vrijgesteld: de gateway limiteert zelf per gebruiker.
export const apiKeyLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  skip: (req) => req.apiKey?.isAdmin === true,
  keyGenerator: (req) => `key:${req.apiKey?.id}`,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Te veel aanvragen met deze API-key, probeer het over een minuut opnieuw" },
});
