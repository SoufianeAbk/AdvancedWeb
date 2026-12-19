import { rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;

function limitMessage(text: string) {
  return { error: text };
}

// Algemene limiet per IP-adres tegen overbelasting van de hele API.
export const apiLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Te veel aanvragen, probeer het over enkele minuten opnieuw"),
});

// Strenge limiet op inloggen en registreren tegen brute-force-aanvallen.
// Enkel mislukte pogingen tellen mee, zodat gewone gebruikers er geen last van hebben.
export const authLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Te veel mislukte pogingen, probeer het binnen 15 minuten opnieuw"),
});

// Mails versturen is een zware taak: maximaal 5 per minuut per ingelogde gebruiker.
export const mailLimiter = rateLimit({
  windowMs: MINUTE,
  limit: 5,
  keyGenerator: (req) => `user:${req.user?.id}`,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limitMessage("Je kan maximaal 5 mails per minuut versturen"),
});
