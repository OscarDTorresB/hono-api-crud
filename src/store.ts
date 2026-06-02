import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

export interface Book {
  id: number;
  title: string;
  author: string;
  year: number;
  genre: string;
}

interface Store {
  books: Book[];
  nextId: number;
}

const DATA_FILE = join(process.cwd(), "books.json");

let store: Store = { books: [], nextId: 1 };

export function loadStore(): void {
  if (existsSync(DATA_FILE)) {
    const raw = readFileSync(DATA_FILE, "utf-8");
    store = JSON.parse(raw) as Store;
    for (const book of store.books) {
      if (typeof book.genre !== "string" || book.genre === "") {
        book.genre = "Unknown";
      }
    }
  } else {
    saveStore();
  }
}

function saveStore(): void {
  writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf-8");
}

export function getAllBooks(): Book[] {
  return store.books;
}

export function getBookById(id: number): Book | undefined {
  return store.books.find((b) => b.id === id);
}

export function createBook(title: string, author: string, year: number, genre: string): Book {
  const book: Book = { id: store.nextId++, title, author, year, genre };
  store.books.push(book);
  saveStore();
  return book;
}

export function updateBook(
  id: number,
  title: string,
  author: string,
  year: number,
  genre: string
): Book | undefined {
  const book = store.books.find((b) => b.id === id);
  if (!book) return undefined;
  book.title = title;
  book.author = author;
  book.year = year;
  book.genre = genre;
  saveStore();
  return book;
}

export function patchBook(
  id: number,
  fields: Partial<Pick<Book, "title" | "author" | "year" | "genre">>
): Book | undefined {
  const book = store.books.find((b) => b.id === id);
  if (!book) return undefined;
  if (fields.title !== undefined) book.title = fields.title;
  if (fields.author !== undefined) book.author = fields.author;
  if (fields.year !== undefined) book.year = fields.year;
  if (fields.genre !== undefined) book.genre = fields.genre;
  saveStore();
  return book;
}

export function deleteBook(id: number): boolean {
  const index = store.books.findIndex((b) => b.id === id);
  if (index === -1) return false;
  store.books.splice(index, 1);
  saveStore();
  return true;
}
