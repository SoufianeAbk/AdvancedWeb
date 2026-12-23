import { Router, type NextFunction, type Request, type Response } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { config } from "../../config";
import { authenticate } from "../middleware/auth";

export const reviewRouter = Router();

const userHeaders = ["x-user-id", "x-user-name", "x-user-role"];

// Recensies lezen is publiek; schrijven, aanpassen en verwijderen vereist een login.
function requireLoginForWrites(req: Request, res: Response, next: NextFunction): void {
  if (req.method === "GET") return next();
  authenticate(req, res, next);
}

// Proxy naar de interne reviews-microservice. De gateway geeft de ingelogde gebruiker
// door via headers en verwijdert die headers als een client ze zelf probeert mee te sturen.
const reviewsProxy = createProxyMiddleware<Request, Response>({
  target: `${config.reviewsServiceUrl}/reviews`,
  changeOrigin: true,
  on: {
    proxyReq: (proxyReq, req) => {
      userHeaders.forEach((header) => proxyReq.removeHeader(header));
      if (req.user) {
        proxyReq.setHeader("x-user-id", String(req.user.id));
        proxyReq.setHeader("x-user-name", encodeURIComponent(req.user.name));
        proxyReq.setHeader("x-user-role", req.user.role);
      }
    },
    error: (_error, _req, res) => {
      const response = res as Response;
      if (!response.headersSent) {
        response.status(503).json({ error: "De reviews-service is niet bereikbaar" });
      }
    },
  },
});

reviewRouter.use(requireLoginForWrites, reviewsProxy);
