import { existsSync } from "node:fs";
import path from "node:path";

// Laadt een optioneel .env-bestand uit de hoofdmap; zonder .env gelden de standaardwaarden.
const envFile = path.join(import.meta.dirname, "..", "..", ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const config = {
  port: Number(process.env.REVIEWS_PORT ?? 3001),
  rabbitmqUrl: process.env.RABBITMQ_URL ?? "amqp://localhost:5672",
  // Gedeelde sleutel waarmee de API Gateway zich bij deze service bekendmaakt.
  gatewayKey: process.env.GATEWAY_KEY ?? "intern-gateway-geheim",
};
