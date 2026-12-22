import { beforeEach, describe, expect, it, vi } from "vitest";
import { addReview, editReview, getReview, listReviews, removeReview } from "../src/business/review.service";
import { publishEvent } from "../src/events/publisher";
import type { Review } from "../src/generated/prisma/client";

// Unittest van de volledige CRUD van de reviews-microservice.
// De datalaag wordt vervangen door een opslag in het geheugen en RabbitMQ door een mock.
const store = vi.hoisted(() => ({ reviews: new Map<number, Review>(), nextId: 1 }));

vi.mock("../src/events/publisher", () => ({ publishEvent: vi.fn() }));

vi.mock("../src/data/review.repository", () => ({
  findReviews: async (bookId?: number) =>
    [...store.reviews.values()].filter((review) => bookId === undefined || review.bookId === bookId),
  findReviewById: async (id: number) => store.reviews.get(id) ?? null,
  createReview: async (data: Omit<Review, "id" | "createdAt" | "updatedAt">) => {
    const review = { ...data, id: store.nextId++, createdAt: new Date(), updatedAt: new Date() };
    store.reviews.set(review.id, review);
    return review;
  },
  updateReview: async (id: number, data: Partial<Review>) => {
    const review = { ...store.reviews.get(id)!, ...data, updatedAt: new Date() };
    store.reviews.set(id, review);
    return review;
  },
  deleteReview: async (id: number) => store.reviews.delete(id),
}));

const author = { id: 1, name: "Jan", role: "USER" };
const otherUser = { id: 2, name: "Piet", role: "USER" };
const admin = { id: 99, name: "Beheerder", role: "ADMIN" };

describe("review.service (CRUD)", () => {
  beforeEach(() => {
    store.reviews.clear();
    vi.mocked(publishEvent).mockClear();
  });

  it("maakt, leest, wijzigt en verwijdert een recensie", async () => {
    const created = await addReview(author, { bookId: 5, rating: 4, comment: "Mooi boek" });
    expect(created).toMatchObject({ bookId: 5, userId: 1, userName: "Jan", rating: 4 });

    expect(await listReviews(5)).toHaveLength(1);
    expect(await listReviews(6)).toHaveLength(0);
    expect(await getReview(created.id)).toEqual(created);

    const updated = await editReview(author, created.id, { rating: 5, comment: "Nog beter" });
    expect(updated).toMatchObject({ id: created.id, rating: 5, comment: "Nog beter" });

    await removeReview(author, created.id);
    await expect(getReview(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("stuurt bij elke wijziging een event naar de API-server", async () => {
    const created = await addReview(author, { bookId: 5, rating: 3, comment: "Oké" });
    await editReview(author, created.id, { rating: 4, comment: "Beter" });
    await removeReview(author, created.id);

    const types = vi.mocked(publishEvent).mock.calls.map(([type]) => type);
    expect(types).toEqual(["review.created", "review.updated", "review.deleted"]);
  });

  it("laat enkel de schrijver of een beheerder een recensie aanpassen", async () => {
    const created = await addReview(author, { bookId: 5, rating: 2, comment: "Matig" });

    await expect(editReview(otherUser, created.id, { rating: 1, comment: "Slecht" })).rejects.toMatchObject({ status: 403 });
    await expect(removeReview(otherUser, created.id)).rejects.toMatchObject({ status: 403 });
    await expect(removeReview(admin, created.id)).resolves.toBeUndefined();
  });

  it("strip interne velden zoals updatedAt", async () => {
    const created = await addReview(author, { bookId: 5, rating: 5, comment: "Top" });

    expect(created).not.toHaveProperty("updatedAt");
  });
});
