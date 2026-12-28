import path from "node:path";
import express from "express";
import { errorHandler, notFound } from "./api/middleware/errors";
import { apiLimiter } from "./api/middleware/rate-limits";
import { apiKeyRouter } from "./api/routes/api-key.routes";
import { authRouter } from "./api/routes/auth.routes";
import { bookRouter } from "./api/routes/book.routes";
import { mailRouter } from "./api/routes/mail.routes";
import { reviewRouter } from "./api/routes/review.routes";
import { systemRouter } from "./api/routes/system.routes";

// Bouwt de Express-app: front-end, API Gateway en foutafhandeling.
export function createApp() {
  const app = express();

  app.use(express.static(path.join(import.meta.dirname, "..", "public")));
  app.use("/api", apiLimiter);

  // Vóór de globale JSON-parser: de proxy stuurt de body ongewijzigd door naar de microservice.
  app.use("/api/reviews", reviewRouter);

  app.use(express.json());
  app.use("/api/auth", authRouter);
  app.use("/api/books", bookRouter);
  app.use("/api/mails", mailRouter);
  app.use("/api/keys", apiKeyRouter);
  app.use("/api", systemRouter);

  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}
