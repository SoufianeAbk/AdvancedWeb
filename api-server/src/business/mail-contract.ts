import { z } from "zod";

// Contract met de externe mail-service: de vorm van de antwoorden die de API-server verwacht.
// De contracttest van de mail-service controleert dat de service zich hieraan houdt.

export const mailContract = z.object({
  id: z.number().int(),
  to: z.string(),
  subject: z.string(),
  status: z.enum(["QUEUED", "SENT", "FAILED"]),
  reference: z.string().nullable(),
  createdAt: z.iso.datetime(),
  sentAt: z.iso.datetime().nullable(),
});

export const apiKeyContract = z.object({
  id: z.number().int(),
  name: z.string(),
  prefix: z.string(),
  isAdmin: z.boolean(),
  revoked: z.boolean(),
  createdAt: z.iso.datetime(),
});

// Enkel bij het aanmaken krijg je de volledige key één keer te zien.
export const createdApiKeyContract = apiKeyContract.extend({ key: z.string() });

export const errorContract = z.object({ error: z.string() });

export type Mail = z.infer<typeof mailContract>;
export type ApiKey = z.infer<typeof apiKeyContract>;
export type CreatedApiKey = z.infer<typeof createdApiKeyContract>;
