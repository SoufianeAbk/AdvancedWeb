import { beforeEach, describe, expect, it, vi } from "vitest";
import { addBook, toPublicBook } from "../../src/business/book.service";
import { createBook, findBookByIsbn } from "../../src/data/book.repository";

// De datalaag wordt gemockt: we testen enkel de businesslogica.
vi.mock("../../src/data/book.repository");

const book = {
  id: 1,
  title: "Dune",
  author: "Frank Herbert",
  year: 1965,
  isbn: "9780441172719",
  description: "",
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("book.service", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("strip de tijdstempels uit een boek", () => {
    expect(toPublicBook(book)).not.toHaveProperty("createdAt");
    expect(toPublicBook(book)).not.toHaveProperty("updatedAt");
    expect(toPublicBook(book).title).toBe("Dune");
  });

  it("weigert een boek met een ISBN dat al bestaat (409)", async () => {
    vi.mocked(findBookByIsbn).mockResolvedValue(book);

    await expect(addBook(book)).rejects.toMatchObject({ status: 409 });
    expect(createBook).not.toHaveBeenCalled();
  });

  it("bewaart een nieuw boek en geeft de publieke versie terug", async () => {
    vi.mocked(findBookByIsbn).mockResolvedValue(null);
    vi.mocked(createBook).mockResolvedValue(book);

    await expect(addBook(book)).resolves.toEqual(toPublicBook(book));
  });
});
