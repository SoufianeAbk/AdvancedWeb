import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";

export function findKeyByHash(keyHash: string) {
  return prisma.apiKey.findUnique({ where: { keyHash } });
}

export function findKeyById(id: number) {
  return prisma.apiKey.findUnique({ where: { id } });
}

export function findAllKeys() {
  return prisma.apiKey.findMany({ orderBy: { id: "asc" } });
}

export function insertKey(data: Prisma.ApiKeyCreateInput) {
  return prisma.apiKey.create({ data });
}

export function markKeyRevoked(id: number) {
  return prisma.apiKey.update({ where: { id }, data: { revoked: true } });
}
