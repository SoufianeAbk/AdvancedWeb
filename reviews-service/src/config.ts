import { existsSync } from "node:fs";

// Laadt een optioneel .env-bestand; zonder .env gelden de standaardwaarden.
if (existsSync(".env")) process.loadEnvFile(".env");

export const config = {
  port: Number(process.env.REVIEWS_PORT ?? 3001),
  rabbitmqUrl: process.env.RABBITMQ_URL ?? "amqp://localhost:5672",
};
