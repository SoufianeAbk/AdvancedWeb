import { existsSync } from "node:fs";
import path from "node:path";

// Laadt een optioneel .env-bestand uit de hoofdmap; zonder .env gelden de standaardwaarden.
const envFile = path.join(import.meta.dirname, "..", "..", ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;

export const config = {
  port: Number(env.MAIL_PORT ?? 3002),
  rabbitmqUrl: env.RABBITMQ_URL ?? "amqp://localhost:5672",
  // Admin-key van de API Gateway; wordt bij het opstarten geregistreerd.
  adminApiKey: env.MAIL_SERVICE_API_KEY ?? "gateway-admin-key",
  // Gesimuleerde verzendtijd van één mail.
  mailDelayMs: Number(env.MAIL_DELAY_MS ?? 3000),
};
