import express from "express";
import { z } from "zod";
import { apiKeyLimiter, requireAdminKey, requireApiKey } from "./api/api-key.middleware";
import { apiKeyRouter } from "./api/api-key.routes";
import { mailDocs } from "./api/docs";
import { errorHandler, notFound } from "./api/http";
import { mailRouter } from "./api/mail.routes";

// Validatiefouten van zod worden in het Nederlands teruggegeven.
z.config(z.locales.nl());

// Externe mail-service: elke klant spreekt hem aan met een eigen X-API-Key.
export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/docs", (_req, res) => {
    res.json(mailDocs);
  });
  app.use("/mails", requireApiKey, apiKeyLimiter, mailRouter);
  app.use("/keys", requireApiKey, requireAdminKey, apiKeyRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
