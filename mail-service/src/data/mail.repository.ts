import type { MailStatus, Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";

export function insertMail(data: Prisma.MailUncheckedCreateInput) {
  return prisma.mail.create({ data });
}

export function findMailById(id: number) {
  return prisma.mail.findUnique({ where: { id } });
}

export function findMails(where: Prisma.MailWhereInput) {
  return prisma.mail.findMany({ where, orderBy: { id: "desc" } });
}

export function setMailStatus(id: number, status: MailStatus) {
  return prisma.mail.update({ where: { id }, data: { status, sentAt: status === "SENT" ? new Date() : null } });
}
