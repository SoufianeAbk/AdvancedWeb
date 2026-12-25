import { Router } from "express";
import { getMailStatus, listOwnMails, shareBook } from "../../business/mail.service";
import { authenticate, currentUser } from "../middleware/auth";
import { mailLimiter } from "../middleware/rate-limits";
import { parseId, validateBody } from "../middleware/validation";
import { shareBookSchema } from "../schemas";

export const mailRouter = Router();

mailRouter.use(authenticate);

// 202 Accepted: de mail-service verstuurt de mail op de achtergrond.
mailRouter.post("/", mailLimiter, validateBody(shareBookSchema), async (req, res) => {
  res.status(202).json(await shareBook(currentUser(req), req.body));
});

mailRouter.get("/", async (req, res) => {
  res.json(await listOwnMails(currentUser(req)));
});

mailRouter.get("/:id", async (req, res) => {
  res.json(await getMailStatus(currentUser(req), parseId(req.params.id)));
});
