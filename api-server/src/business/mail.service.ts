import type { AuthUser } from "./auth.service";
import { getBook } from "./book.service";
import { HttpError } from "./errors";
import { getMail, listMails, sendMail } from "./mail-client";
import type { Mail } from "./mail-contract";

export interface ShareBookInput {
  bookId: number;
  to: string;
  message: string;
}

export type PublicMail = Omit<Mail, "reference">;

// Via de referentie weet de API-server welke gebruiker een mail verstuurde.
function referenceFor(user: AuthUser): string {
  return `user:${user.id}`;
}

// Strip de interne referentie voor we een mail teruggeven.
export function toPublicMail(mail: Mail): PublicMail {
  const { id, to, subject, status, createdAt, sentAt } = mail;
  return { id, to, subject, status, createdAt, sentAt };
}

// Stuurt een boekaanbeveling via de externe mail-service (wordt asynchroon verstuurd).
export async function shareBook(user: AuthUser, input: ShareBookInput): Promise<PublicMail> {
  const book = await getBook(input.bookId);
  const body = [`${user.name} raadt je "${book.title}" van ${book.author} (${book.year}) aan.`, input.message]
    .filter(Boolean)
    .join("\n\n");
  const mail = await sendMail({
    to: input.to,
    subject: `Boektip: ${book.title}`,
    body,
    reference: referenceFor(user),
  });
  return toPublicMail(mail);
}

export async function listOwnMails(user: AuthUser): Promise<PublicMail[]> {
  const mails = await listMails(referenceFor(user));
  return mails.map(toPublicMail);
}

// Gebruikers zien enkel hun eigen mails, beheerders zien alle mails.
export async function getMailStatus(user: AuthUser, id: number): Promise<PublicMail> {
  const mail = await getMail(id);
  if (mail.reference !== referenceFor(user) && user.role !== "ADMIN") {
    throw new HttpError(404, "Mail niet gevonden");
  }
  return toPublicMail(mail);
}
