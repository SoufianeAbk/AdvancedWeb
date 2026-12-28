import { json, Router, type NextFunction, type Request, type Response } from "express";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";
import { getBook } from "../../business/book.service";
import { config } from "../../config";
import { authenticate } from "../middleware/auth";

export const reviewRouter = Router();

const userHeaders = ["x-user-id", "x-user-name", "x-user-role"];

// Recensies lezen is publiek; schrijven, aanpassen en verwijderen vereist een login.
function requireLoginForWrites(req: Request, res: Response, next: NextFunction): void {
  if (req.method === "GET") return next();
  authenticate(req, res, next);
}

// De boeken staan in de database van de gateway, dus die controleert of het boek bestaat (anders 404).
// Een ontbrekend of ongeldig bookId weigert de reviews-service zelf met 400.
async function requireExistingBook(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const bookId = req.body?.bookId;
  if (Number.isSafeInteger(bookId) && bookId > 0) await getBook(bookId);
  next();
}

// Proxy naar de interne reviews-microservice. De gateway bewijst wie hij is met een sleutel en geeft
// de ingelogde gebruiker door via headers; headers die een client zelf meestuurt, worden verwijderd.
const reviewsProxy = createProxyMiddleware<Request, Response>({
  target: `${config.reviewsServiceUrl}/reviews`,
  changeOrigin: true,
  on: {
    proxyReq: (proxyReq, req) => {
      userHeaders.forEach((header) => proxyReq.removeHeader(header));
      proxyReq.setHeader("x-gateway-key", config.gatewayKey);
      if (req.user) {
        proxyReq.setHeader("x-user-id", String(req.user.id));
        proxyReq.setHeader("x-user-name", encodeURIComponent(req.user.name));
        proxyReq.setHeader("x-user-role", req.user.role);
      }
      // Stuurt een al gelezen body opnieuw mee; moet na het zetten van de headers gebeuren.
      fixRequestBody(proxyReq, req);
    },
    error: (_error, _req, res) => {
      const response = res as Response;
      if (!response.headersSent) {
        response.status(503).json({ error: "De reviews-service is niet bereikbaar" });
      }
    },
  },
});

reviewRouter.use(requireLoginForWrites);
// Enkel bij een nieuwe recensie leest de gateway de body, om het boek te controleren.
reviewRouter.post("/", json(), requireExistingBook);
reviewRouter.use(reviewsProxy);
