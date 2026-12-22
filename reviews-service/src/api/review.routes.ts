import { Router, type Request } from "express";
import { z } from "zod";
import { HttpError } from "../business/errors";
import {
  addReview,
  editReview,
  getReview,
  listReviews,
  removeReview,
  type Requester,
} from "../business/review.service";
import { parseId, validateBody } from "./http";

const contentSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

const newReviewSchema = contentSchema.extend({
  bookId: z.number().int().positive(),
});

// Leest de ingelogde gebruiker uit de headers die de API Gateway meestuurt.
function requester(req: Request): Requester {
  const id = Number(req.header("x-user-id"));
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(401, "Geen ingelogde gebruiker ontvangen van de API Gateway");
  }
  return {
    id,
    name: decodeURIComponent(req.header("x-user-name") ?? "Onbekend"),
    role: req.header("x-user-role") ?? "USER",
  };
}

export const reviewRouter = Router();

reviewRouter.get("/", async (req, res) => {
  const bookId = req.query.bookId === undefined ? undefined : parseId(req.query.bookId);
  res.json(await listReviews(bookId));
});

reviewRouter.get("/:id", async (req, res) => {
  res.json(await getReview(parseId(req.params.id)));
});

reviewRouter.post("/", validateBody(newReviewSchema), async (req, res) => {
  res.status(201).json(await addReview(requester(req), req.body));
});

reviewRouter.put("/:id", validateBody(contentSchema), async (req, res) => {
  res.json(await editReview(requester(req), parseId(req.params.id), req.body));
});

reviewRouter.delete("/:id", async (req, res) => {
  await removeReview(requester(req), parseId(req.params.id));
  res.status(204).end();
});
