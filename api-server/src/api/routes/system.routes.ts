import { Router } from "express";
import { fetchServiceDocs, getStatus } from "../../business/system.service";
import { config } from "../../config";
import { isEventBusOnline } from "../../events/consumer";
import { gatewayDocs } from "../docs";

export const systemRouter = Router();

systemRouter.get("/status", async (_req, res) => {
  res.json(await getStatus(isEventBusOnline()));
});

// Bundelt de documentatie van de gateway en van beide microservices.
systemRouter.get("/docs", async (_req, res) => {
  const services = await Promise.all([
    fetchServiceDocs("Reviews-service (interne microservice)", config.reviewsServiceUrl),
    fetchServiceDocs("Mail-service (externe API met X-API-Key)", config.mailServiceUrl),
  ]);
  res.json([{ name: "API Gateway", baseUrl: `http://localhost:${config.port}`, routes: gatewayDocs }, ...services]);
});
