import { Router } from "express";
import { addBook, editBook, getBook, listBooks, removeBook } from "../../business/book.service";
import { authenticate, requireRole } from "../middleware/auth";
import { parseId, validateBody } from "../middleware/validation";
import { bookSchema } from "../schemas";

// Boeken lezen is publiek, boeken beheren mag enkel een beheerder.
export const bookRouter = Router();

bookRouter.get("/", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  res.json(await listBooks(search));
});

bookRouter.get("/:id", async (req, res) => {
  res.json(await getBook(parseId(req.params.id)));
});

bookRouter.post("/", authenticate, requireRole("ADMIN"), validateBody(bookSchema), async (req, res) => {
  res.status(201).json(await addBook(req.body));
});

bookRouter.put("/:id", authenticate, requireRole("ADMIN"), validateBody(bookSchema), async (req, res) => {
  res.json(await editBook(parseId(req.params.id), req.body));
});

bookRouter.delete("/:id", authenticate, requireRole("ADMIN"), async (req, res) => {
  await removeBook(parseId(req.params.id));
  res.status(204).end();
});
