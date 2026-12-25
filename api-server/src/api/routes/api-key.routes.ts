import { Router } from "express";
import { createApiKey, listApiKeys, revokeApiKey } from "../../business/mail-client";
import { authenticate, requireRole } from "../middleware/auth";
import { parseId, validateBody } from "../middleware/validation";
import { apiKeySchema } from "../schemas";

// Beheer van de API-keys van de externe mail-service; enkel voor beheerders.
export const apiKeyRouter = Router();

apiKeyRouter.use(authenticate, requireRole("ADMIN"));

apiKeyRouter.get("/", async (_req, res) => {
  res.json(await listApiKeys());
});

apiKeyRouter.post("/", validateBody(apiKeySchema), async (req, res) => {
  res.status(201).json(await createApiKey(req.body.name));
});

apiKeyRouter.delete("/:id", async (req, res) => {
  await revokeApiKey(parseId(req.params.id));
  res.status(204).end();
});
