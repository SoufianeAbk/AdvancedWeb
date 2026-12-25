import { Router } from "express";
import { z } from "zod";
import { createApiKey, listApiKeys, revokeApiKey } from "../business/api-key.service";
import { currentKey } from "./api-key.middleware";
import { parseId, validateBody } from "./http";

const keySchema = z.object({
  name: z.string().trim().min(2).max(50),
});

// Beheersysteem voor API-keys (enkel met een admin-key).
export const apiKeyRouter = Router();

apiKeyRouter.get("/", async (_req, res) => {
  res.json(await listApiKeys());
});

apiKeyRouter.post("/", validateBody(keySchema), async (req, res) => {
  res.status(201).json(await createApiKey(req.body.name));
});

apiKeyRouter.delete("/:id", async (req, res) => {
  await revokeApiKey(currentKey(req), parseId(req.params.id));
  res.status(204).end();
});
