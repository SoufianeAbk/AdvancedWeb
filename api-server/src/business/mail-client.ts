import { z } from "zod";
import { config } from "../config";
import { HttpError } from "./errors";
import {
  apiKeyContract,
  createdApiKeyContract,
  mailContract,
  type ApiKey,
  type CreatedApiKey,
  type Mail,
} from "./mail-contract";

export interface SendMailInput {
  to: string;
  subject: string;
  body: string;
  reference: string;
}

// Fouten van de mail-service die betekenis hebben voor de gebruiker geven we door.
const forwardedStatuses = [400, 404, 429];

// Roept de externe mail-service aan met fetch en de admin-API-key van de API-server.
async function callMailService(path: string, init: RequestInit = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${config.mailServiceUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", "X-API-Key": config.mailServiceApiKey },
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    if ((error as Error).name === "TimeoutError") {
      throw new HttpError(504, "De mail-service antwoordt niet op tijd");
    }
    throw new HttpError(503, "De mail-service is niet bereikbaar");
  }

  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body;
  if (forwardedStatuses.includes(response.status)) {
    throw new HttpError(response.status, body.error ?? "Fout bij de mail-service", body.details);
  }
  throw new HttpError(502, "De mail-service gaf een onverwachte fout terug");
}

// Controleert of het antwoord voldoet aan het contract en strip onbekende velden.
function parseContract<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new HttpError(502, "De mail-service gaf een ongeldig antwoord terug");
  return result.data;
}

export async function sendMail(input: SendMailInput): Promise<Mail> {
  const data = await callMailService("/mails", { method: "POST", body: JSON.stringify(input) });
  return parseContract(mailContract, data);
}

export async function getMail(id: number): Promise<Mail> {
  return parseContract(mailContract, await callMailService(`/mails/${id}`));
}

export async function listMails(reference: string): Promise<Mail[]> {
  const data = await callMailService(`/mails?reference=${encodeURIComponent(reference)}`);
  return parseContract(z.array(mailContract), data);
}

export async function listApiKeys(): Promise<ApiKey[]> {
  return parseContract(z.array(apiKeyContract), await callMailService("/keys"));
}

export async function createApiKey(name: string): Promise<CreatedApiKey> {
  const data = await callMailService("/keys", { method: "POST", body: JSON.stringify({ name }) });
  return parseContract(createdApiKeyContract, data);
}

export async function revokeApiKey(id: number): Promise<void> {
  await callMailService(`/keys/${id}`, { method: "DELETE" });
}
