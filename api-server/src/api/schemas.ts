import { z } from "zod";

// Validatiefouten van zod worden in het Nederlands teruggegeven.
z.config(z.locales.nl());

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(50),
  email: z.email(),
  password: z.string().min(8, "Het wachtwoord moet minstens 8 tekens bevatten").max(100),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const bookSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(100),
  year: z.number().int().min(0).max(new Date().getFullYear()),
  isbn: z.string().regex(/^(\d{10}|\d{13})$/, "Een ISBN bestaat uit 10 of 13 cijfers"),
  description: z.string().trim().max(1000).default(""),
});

export const shareBookSchema = z.object({
  bookId: z.number().int().positive(),
  to: z.email(),
  message: z.string().trim().max(500).default(""),
});

export const apiKeySchema = z.object({
  name: z.string().trim().min(2).max(50),
});
