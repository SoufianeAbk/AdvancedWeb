import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";

export function findReviews(bookId?: number) {
  return prisma.review.findMany({ where: { bookId }, orderBy: { createdAt: "desc" } });
}

export function findReviewById(id: number) {
  return prisma.review.findUnique({ where: { id } });
}

export function createReview(data: Prisma.ReviewCreateInput) {
  return prisma.review.create({ data });
}

export function updateReview(id: number, data: Prisma.ReviewUpdateInput) {
  return prisma.review.update({ where: { id }, data });
}

export function deleteReview(id: number) {
  return prisma.review.delete({ where: { id } });
}
