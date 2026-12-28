import express from "express";
import { z } from "zod";
import { reviewDocs } from "./api/docs";
import { errorHandler, notFound, requireGateway } from "./api/http";
import { reviewRouter } from "./api/review.routes";

// Validatiefouten van zod worden in het Nederlands teruggegeven.
z.config(z.locales.nl());

// Interne microservice: enkel bereikbaar via de proxy van de API Gateway.
export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/docs", (_req, res) => {
    res.json(reviewDocs);
  });
  app.use("/reviews", requireGateway, reviewRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
