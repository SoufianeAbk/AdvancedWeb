import {
  countBooks,
  createBook,
  createBooks,
  deleteBook,
  findBookById,
  findBookByIsbn,
  findBooks,
  updateBook,
} from "../data/book.repository";
import type { Book } from "../generated/prisma/client";
import { HttpError } from "./errors";

export type PublicBook = Pick<Book, "id" | "title" | "author" | "year" | "isbn" | "description">;

export interface BookInput {
  title: string;
  author: string;
  year: number;
  isbn: string;
  description: string;
}

const sampleBooks: BookInput[] = [
  { title: "Clean Code", author: "Robert C. Martin", year: 2008, isbn: "9780132350884", description: "Handboek over leesbare en onderhoudbare code." },
  { title: "The Pragmatic Programmer", author: "Andrew Hunt & David Thomas", year: 1999, isbn: "9780201616224", description: "Praktische tips voor softwareontwikkelaars." },
  { title: "1984", author: "George Orwell", year: 1949, isbn: "9780451524935", description: "Dystopische roman over een totalitaire staat." },
  { title: "The Hobbit", author: "J.R.R. Tolkien", year: 1937, isbn: "9780547928227", description: "Het avontuur van Bilbo Balings." },
];

// Strip interne velden zoals tijdstempels voor we een boek teruggeven.
export function toPublicBook(book: Book): PublicBook {
  const { id, title, author, year, isbn, description } = book;
  return { id, title, author, year, isbn, description };
}

export async function listBooks(search?: string): Promise<PublicBook[]> {
  const books = await findBooks(search);
  return books.map(toPublicBook);
}

export async function getBook(id: number): Promise<PublicBook> {
  const book = await findBookById(id);
  if (!book) throw new HttpError(404, "Boek niet gevonden");
  return toPublicBook(book);
}

// Een ISBN mag maar één keer voorkomen (behalve bij het boek zelf).
async function assertIsbnAvailable(isbn: string, ownId?: number): Promise<void> {
  const existing = await findBookByIsbn(isbn);
  if (existing && existing.id !== ownId) {
    throw new HttpError(409, "Er bestaat al een boek met dit ISBN");
  }
}

export async function addBook(input: BookInput): Promise<PublicBook> {
  await assertIsbnAvailable(input.isbn);
  return toPublicBook(await createBook(input));
}

export async function editBook(id: number, input: BookInput): Promise<PublicBook> {
  await getBook(id);
  await assertIsbnAvailable(input.isbn, id);
  return toPublicBook(await updateBook(id, input));
}

export async function removeBook(id: number): Promise<void> {
  await getBook(id);
  await deleteBook(id);
}

// Vult een lege database met enkele voorbeeldboeken.
export async function ensureSampleBooks(): Promise<void> {
  if ((await countBooks()) > 0) return;
  await createBooks(sampleBooks);
  console.log(`${sampleBooks.length} voorbeeldboeken toegevoegd`);
}
