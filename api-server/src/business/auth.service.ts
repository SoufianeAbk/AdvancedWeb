import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { createUser, findUserByEmail, findUserById } from "../data/user.repository";
import type { Role, User } from "../generated/prisma/client";
import { HttpError } from "./errors";

export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

// De gegevens die in de JWT zitten en bij elke request beschikbaar zijn.
export interface AuthUser {
  id: number;
  name: string;
  role: Role;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// Strip het wachtwoord en andere interne velden voor we een gebruiker teruggeven.
export function toPublicUser(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function createToken(user: AuthUser): string {
  return jwt.sign({ name: user.name, role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresInSeconds,
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    return { id: Number(payload.sub), name: payload.name, role: payload.role };
  } catch {
    throw new HttpError(401, "Ongeldige of verlopen token");
  }
}

function withToken(user: User) {
  return { user: toPublicUser(user), token: createToken(user) };
}

export async function register(input: RegisterInput) {
  const email = input.email.toLowerCase();
  const password = await bcrypt.hash(input.password, 10);
  // De unieke index op e-mail beslist (Prisma-code P2002), ook als twee registraties tegelijk binnenkomen.
  const user = await createUser({ ...input, email, password }).catch((error) => {
    if (error.code === "P2002") throw new HttpError(409, "Dit e-mailadres is al in gebruik");
    throw error;
  });
  return withToken(user);
}

export async function login(email: string, password: string) {
  const user = await findUserByEmail(email.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, "Ongeldig e-mailadres of wachtwoord");
  }
  return withToken(user);
}

export async function getProfile(id: number): Promise<PublicUser> {
  const user = await findUserById(id);
  if (!user) throw new HttpError(404, "Gebruiker niet gevonden");
  return toPublicUser(user);
}

// Maakt bij het opstarten een beheerder aan als die nog niet bestaat.
export async function ensureAdmin(email: string, password: string): Promise<void> {
  if (await findUserByEmail(email)) return;
  await createUser({ name: "Beheerder", email, password: await bcrypt.hash(password, 10), role: "ADMIN" });
  console.log(`Beheerder aangemaakt: ${email}`);
}
