import { existsSync } from "node:fs";

// Laadt een optioneel .env-bestand; zonder .env gelden de standaardwaarden.
if (existsSync(".env")) process.loadEnvFile(".env");

const env = process.env;

export const config = {
  port: Number(env.API_PORT ?? 3000),
  jwtSecret: env.JWT_SECRET ?? "verander-dit-geheim",
  jwtExpiresInSeconds: 2 * 60 * 60,
  reviewsServiceUrl: env.REVIEWS_SERVICE_URL ?? "http://localhost:3001",
  mailServiceUrl: env.MAIL_SERVICE_URL ?? "http://localhost:3002",
  mailServiceApiKey: env.MAIL_SERVICE_API_KEY ?? "gateway-admin-key",
  rabbitmqUrl: env.RABBITMQ_URL ?? "amqp://localhost:5672",
  adminEmail: env.ADMIN_EMAIL ?? "admin@bibliotheek.be",
  adminPassword: env.ADMIN_PASSWORD ?? "Admin123!",
};
