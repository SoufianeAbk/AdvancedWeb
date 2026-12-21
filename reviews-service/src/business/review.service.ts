import {
  createReview,
  deleteReview,
  findReviewById,
  findReviews,
  updateReview,
} from "../data/review.repository";
import { publishEvent } from "../events/publisher";
import type { Review } from "../generated/prisma/client";
import { HttpError } from "./errors";

// De gebruiker die de API Gateway meestuurt bij schrijfacties.
export interface Requester {
  id: number;
  name: string;
  role: string;
}

export interface ReviewContent {
  rating: number;
  comment: string;
}

export interface NewReview extends ReviewContent {
  bookId: number;
}

export type PublicReview = Omit<Review, "updatedAt">;

// Strip interne velden voor we een recensie teruggeven.
export function toPublicReview(review: Review): PublicReview {
  const { id, bookId, userId, userName, rating, comment, createdAt } = review;
  return { id, bookId, userId, userName, rating, comment, createdAt };
}

export async function listReviews(bookId?: number): Promise<PublicReview[]> {
  const reviews = await findReviews(bookId);
  return reviews.map(toPublicReview);
}

async function findOrFail(id: number): Promise<Review> {
  const review = await findReviewById(id);
  if (!review) throw new HttpError(404, "Recensie niet gevonden");
  return review;
}

// Enkel de schrijver van een recensie of een beheerder mag die aanpassen.
function assertCanModify(requester: Requester, review: Review): void {
  if (review.userId !== requester.id && requester.role !== "ADMIN") {
    throw new HttpError(403, "Je kan enkel je eigen recensies aanpassen");
  }
}

export async function getReview(id: number): Promise<PublicReview> {
  return toPublicReview(await findOrFail(id));
}

export async function addReview(requester: Requester, input: NewReview): Promise<PublicReview> {
  const review = await createReview({ ...input, userId: requester.id, userName: requester.name });
  publishEvent("review.created", { id: review.id, bookId: review.bookId, rating: review.rating });
  return toPublicReview(review);
}

export async function editReview(requester: Requester, id: number, input: ReviewContent): Promise<PublicReview> {
  assertCanModify(requester, await findOrFail(id));
  const review = await updateReview(id, input);
  publishEvent("review.updated", { id, rating: review.rating });
  return toPublicReview(review);
}

export async function removeReview(requester: Requester, id: number): Promise<void> {
  assertCanModify(requester, await findOrFail(id));
  await deleteReview(id);
  publishEvent("review.deleted", { id });
}
