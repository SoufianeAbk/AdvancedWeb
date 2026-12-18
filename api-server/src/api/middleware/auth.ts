import type { NextFunction, Request, Response } from "express";
import { verifyToken, type AuthUser } from "../../business/auth.service";
import { HttpError } from "../../business/errors";
import type { Role } from "../../generated/prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Controleert de JWT uit de Authorization-header en bewaart de gebruiker op de request.
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Je moet ingelogd zijn om dit te doen");
  }
  req.user = verifyToken(token);
  next();
}

// Laat enkel gebruikers met de juiste rol door; gebruik altijd na authenticate.
export function requireRole(role: Role) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (req.user?.role !== role) {
      throw new HttpError(403, "Je hebt geen rechten voor deze actie");
    }
    next();
  };
}

// Geeft de ingelogde gebruiker terug in routes die achter authenticate staan.
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, "Je moet ingelogd zijn om dit te doen");
  return req.user;
}
