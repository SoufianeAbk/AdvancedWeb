import { Router } from "express";
import { z } from "zod";
import { getMail, listMails, queueMail } from "../business/mail.service";
import { currentKey } from "./api-key.middleware";
import { parseId, validateBody } from "./http";

const mailSchema = z.object({
  to: z.email(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  reference: z.string().trim().max(100).optional(),
});

export const mailRouter = Router();

// 202 Accepted: de mail staat in de wachtrij en wordt op de achtergrond verstuurd.
mailRouter.post("/", validateBody(mailSchema), async (req, res) => {
  res.status(202).json(await queueMail(currentKey(req), req.body));
});

mailRouter.get("/", async (req, res) => {
  const reference = typeof req.query.reference === "string" ? req.query.reference : undefined;
  res.json(await listMails(currentKey(req), reference));
});

mailRouter.get("/:id", async (req, res) => {
  res.json(await getMail(currentKey(req), parseId(req.params.id)));
});
