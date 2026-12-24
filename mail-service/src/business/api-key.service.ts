import { createHash, randomBytes } from "node:crypto";
import { findAllKeys, findKeyByHash, findKeyById, insertKey, markKeyRevoked } from "../data/api-key.repository";
import type { ApiKey } from "../generated/prisma/client";
import { HttpError } from "./errors";

export type PublicApiKey = Omit<ApiKey, "keyHash">;

// We bewaren nooit de key zelf, enkel een SHA-256-hash ervan.
export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

// Strip de hash: die mag de service nooit verlaten.
export function toPublicApiKey(apiKey: ApiKey): PublicApiKey {
  const { id, name, prefix, isAdmin, revoked, createdAt } = apiKey;
  return { id, name, prefix, isAdmin, revoked, createdAt };
}

export async function authenticateApiKey(key: string): Promise<ApiKey> {
  const apiKey = await findKeyByHash(hashKey(key));
  if (!apiKey || apiKey.revoked) throw new HttpError(401, "Ongeldige of ingetrokken API-key");
  return apiKey;
}

export async function listApiKeys(): Promise<PublicApiKey[]> {
  const keys = await findAllKeys();
  return keys.map(toPublicApiKey);
}

// De volledige key wordt enkel bij het aanmaken één keer teruggegeven.
export async function createApiKey(name: string): Promise<PublicApiKey & { key: string }> {
  const key = `mk_${randomBytes(24).toString("hex")}`;
  const apiKey = await insertKey({ name, prefix: key.slice(0, 8), keyHash: hashKey(key) });
  return { ...toPublicApiKey(apiKey), key };
}

export async function revokeApiKey(requester: ApiKey, id: number): Promise<void> {
  if (requester.id === id) throw new HttpError(400, "Je kan je eigen API-key niet intrekken");
  if (!(await findKeyById(id))) throw new HttpError(404, "API-key niet gevonden");
  await markKeyRevoked(id);
}

// Registreert de admin-key van de API Gateway als die nog niet bestaat.
export async function ensureAdminKey(key: string): Promise<void> {
  if (await findKeyByHash(hashKey(key))) return;
  await insertKey({ name: "API Gateway", prefix: key.slice(0, 8), keyHash: hashKey(key), isAdmin: true });
  console.log("Admin-API-key van de API Gateway geregistreerd");
}
