import { Hono } from "hono";
import {
  getAllBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} from "./store.js";

const books = new Hono();

function isValidBody(
  body: unknown
): body is { title: string; author: string; year: number; genre: string } {
  if (typeof body !== "object" || body === null) return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.title === "string" &&
    b.title.trim() !== "" &&
    typeof b.author === "string" &&
    b.author.trim() !== "" &&
    typeof b.year === "number" &&
    Number.isInteger(b.year) &&
    typeof b.genre === "string" &&
    b.genre.trim() !== ""
  );
}

books.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!isValidBody(body)) return c.json({ error: "Invalid body" }, 400);
  const book = createBook(body.title, body.author, body.year, body.genre);
  return c.json(book, 201);
});

books.get("/", (c) => {
  const author = c.req.query("author");
  const all = getAllBooks();
  const result = author !== undefined ? all.filter((b) => b.author.toLowerCase() === author.toLowerCase()) : all;
  return c.json(result);
});

books.get("/:id", (c) => {
  const id = Number(c.req.param("id"));
  const book = getBookById(id);
  if (!book) return c.json({ error: "Not found" }, 404);
  return c.json(book);
});

books.put("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = await c.req.json().catch(() => null);
  if (!isValidBody(body)) return c.json({ error: "Invalid body" }, 400);
  const book = updateBook(id, body.title, body.author, body.year, body.genre);
  if (!book) return c.json({ error: "Not found" }, 404);
  return c.json(book);
});

books.delete("/:id", (c) => {
  const id = Number(c.req.param("id"));
  const deleted = deleteBook(id);
  if (!deleted) return c.json({ error: "Not found" }, 404);
  return new Response(null, { status: 204 });
});

export default books;
