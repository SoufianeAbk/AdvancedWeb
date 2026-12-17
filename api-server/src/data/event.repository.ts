import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";

export function createEvent(data: Prisma.EventCreateInput) {
  return prisma.event.create({ data });
}

export function countEventsByType() {
  return prisma.event.groupBy({ by: ["type"], _count: { _all: true } });
}

export function findRecentEvents(limit: number) {
  return prisma.event.findMany({ orderBy: { id: "desc" }, take: limit });
}
