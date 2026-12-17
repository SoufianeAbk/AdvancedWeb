import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";

// Zoekt op titel of auteur; zonder zoekterm worden alle boeken teruggegeven.
export function findBooks(search?: string) {
  const where = search
    ? { OR: [{ title: { contains: search } }, { author: { contains: search } }] }
    : undefined;
  return prisma.book.findMany({ where, orderBy: { title: "asc" } });
}

export function findBookById(id: number) {
  return prisma.book.findUnique({ where: { id } });
}

export function findBookByIsbn(isbn: string) {
  return prisma.book.findUnique({ where: { isbn } });
}

export function countBooks() {
  return prisma.book.count();
}

export function createBook(data: Prisma.BookCreateInput) {
  return prisma.book.create({ data });
}

export function createBooks(data: Prisma.BookCreateInput[]) {
  return prisma.book.createMany({ data });
}

export function updateBook(id: number, data: Prisma.BookUpdateInput) {
  return prisma.book.update({ where: { id }, data });
}

export function deleteBook(id: number) {
  return prisma.book.delete({ where: { id } });
}
