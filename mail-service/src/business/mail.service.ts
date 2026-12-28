import { config } from "../config";
import { findMailById, findMails, insertMail, setMailStatus } from "../data/mail.repository";
import { publishEvent } from "../events/publisher";
import type { ApiKey, Mail } from "../generated/prisma/client";
import { HttpError } from "./errors";

export interface MailInput {
  to: string;
  subject: string;
  body: string;
  reference?: string;
}

export type PublicMail = Omit<Mail, "body" | "apiKeyId">;

// Strip de inhoud en de interne koppeling met de API-key.
export function toPublicMail(mail: Mail): PublicMail {
  const { id, to, subject, status, reference, createdAt, sentAt } = mail;
  return { id, to, subject, status, reference, createdAt, sentAt };
}

// Simuleert het versturen van een mail; adressen op het domein fail.test mislukken altijd.
async function deliverMail(mail: Mail): Promise<void> {
  const status = mail.to.endsWith("@fail.test") ? "FAILED" : "SENT";
  await setMailStatus(mail.id, status);
  publishEvent(status === "SENT" ? "mail.sent" : "mail.failed", { id: mail.id, to: mail.to });
  console.log(`Mail ${mail.id} naar ${mail.to}: ${status}`);
}

// Het versturen duurt even en gebeurt daarom op de achtergrond.
function scheduleDelivery(mail: Mail): void {
  setTimeout(() => {
    deliverMail(mail).catch((error) => console.error(`Mail ${mail.id} kon niet verwerkt worden`, error));
  }, config.mailDelayMs);
}

export async function queueMail(apiKey: ApiKey, input: MailInput): Promise<PublicMail> {
  // Via de referentie koppelt de API-server een mail aan een gebruiker. Mocht elke klant ze kiezen,
  // dan kon die een mail in andermans lijst zetten; daarom mag enkel een admin-key ze meegeven.
  if (input.reference && !apiKey.isAdmin) {
    throw new HttpError(403, "Enkel een admin-API-key mag een reference meegeven");
  }
  const mail = await insertMail({ ...input, apiKeyId: apiKey.id });
  scheduleDelivery(mail);
  return toPublicMail(mail);
}

// Mails die nog in de wachtrij stonden bij een herstart worden alsnog verstuurd.
export async function resumeQueuedMails(): Promise<void> {
  const queued = await findMails({ status: "QUEUED" });
  queued.forEach(scheduleDelivery);
}

// Een gewone key ziet enkel zijn eigen mails, een admin-key ziet alle mails.
export async function listMails(apiKey: ApiKey, reference?: string): Promise<PublicMail[]> {
  const mails = await findMails({ apiKeyId: apiKey.isAdmin ? undefined : apiKey.id, reference });
  return mails.map(toPublicMail);
}

export async function getMail(apiKey: ApiKey, id: number): Promise<PublicMail> {
  const mail = await findMailById(id);
  if (!mail || (!apiKey.isAdmin && mail.apiKeyId !== apiKey.id)) {
    throw new HttpError(404, "Mail niet gevonden");
  }
  return toPublicMail(mail);
}
