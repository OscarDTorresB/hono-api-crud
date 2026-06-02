import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { serve } from "@hono/node-server";
import type { ServerType } from "@hono/node-server";
import { existsSync, unlinkSync, writeFileSync } from "fs";
import { join } from "path";
import app from "./app.js";
import { loadStore } from "./store.js";

const DATA_FILE = join(process.cwd(), "books.json");
const PORT = 3333;
const BASE = `http://localhost:${PORT}/books`;

let server: ServerType;

beforeAll(async () => {
  // Start with an empty store
  if (existsSync(DATA_FILE)) unlinkSync(DATA_FILE);
  writeFileSync(DATA_FILE, JSON.stringify({ books: [], nextId: 1 }, null, 2));
  loadStore();

  await new Promise<void>((resolve) => {
    server = serve({ fetch: app.fetch, port: PORT }, () => resolve());
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve()))
  );
  if (existsSync(DATA_FILE)) unlinkSync(DATA_FILE);
});

async function json(res: Response) {
  return res.json();
}

describe("POST /books", () => {
  it("creates a book and returns 201 with the book including id", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Dune", author: "Frank Herbert", year: 1965, genre: "Science Fiction" }),
    });
    expect(res.status).toBe(201);
    const body = await json(res);
    expect(body).toMatchObject({ id: 1, title: "Dune", author: "Frank Herbert", year: 1965, genre: "Science Fiction" });
  });

  it("ignores id supplied by client", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: 999, title: "1984", author: "George Orwell", year: 1949, genre: "Dystopian" }),
    });
    expect(res.status).toBe(201);
    const body = await json(res);
    expect(body.id).not.toBe(999);
    expect(body.id).toBe(2);
  });

  it("returns 400 when title is missing", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: "Someone", year: 2000, genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when title is empty string", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "", author: "Someone", year: 2000, genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when author is missing", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", year: 2000, genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when author is empty string", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "", year: 2000, genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when year is missing", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "Someone", genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when year is a float", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "Someone", year: 2000.5, genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when year is a string", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "Someone", year: "2000", genre: "Fiction" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when genre is missing", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "Someone", year: 2000 }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 when genre is empty string", async () => {
    const res = await fetch(BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Some Book", author: "Someone", year: 2000, genre: "" }),
    });
    expect(res.status).toBe(400);
  });
});

describe("GET /books", () => {
  it("returns 200 with an array of all books", async () => {
    const res = await fetch(BASE);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThanOrEqual(2);
  });

  it("filters by author when author param matches", async () => {
    const res = await fetch(`${BASE}?author=Frank+Herbert`);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((b: { author: string }) => b.author === "Frank Herbert")).toBe(true);
  });

  it("filters by author case-insensitively", async () => {
    const res = await fetch(`${BASE}?author=frank+herbert`);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((b: { author: string }) => b.author.toLowerCase() === "frank herbert")).toBe(true);
  });

  it("returns empty array when author param matches nothing", async () => {
    const res = await fetch(`${BASE}?author=Unknown+Author`);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body).toEqual([]);
  });
});

describe("GET /books/:id", () => {
  it("returns 200 with the matching book", async () => {
    const res = await fetch(`${BASE}/1`);
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.id).toBe(1);
    expect(body.title).toBe("Dune");
  });

  it("returns 404 for a non-existent id", async () => {
    const res = await fetch(`${BASE}/9999`);
    expect(res.status).toBe(404);
  });
});

describe("PUT /books/:id", () => {
  it("fully replaces the book and returns 200", async () => {
    const res = await fetch(`${BASE}/1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Dune Messiah", author: "Frank Herbert", year: 1969, genre: "Science Fiction" }),
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body).toMatchObject({ id: 1, title: "Dune Messiah", author: "Frank Herbert", year: 1969, genre: "Science Fiction" });
  });

  it("returns 404 for a non-existent id", async () => {
    const res = await fetch(`${BASE}/9999`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "X", author: "Y", year: 2000, genre: "Fiction" }),
    });
    expect(res.status).toBe(404);
  });

  it("returns 400 when body is invalid", async () => {
    const res = await fetch(`${BASE}/1`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "", author: "Frank Herbert", year: 1969, genre: "Science Fiction" }),
    });
    expect(res.status).toBe(400);
  });
});

describe("PATCH /books/:id", () => {
  it("partially updates a single field and returns 200 with the updated book", async () => {
    const res = await fetch(`${BASE}/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Dune Updated" }),
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.id).toBe(1);
    expect(body.title).toBe("Dune Updated");
    expect(body.author).toBe("Frank Herbert");
  });

  it("partially updates multiple fields and returns 200 with the updated book", async () => {
    const res = await fetch(`${BASE}/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year: 1970, genre: "Space Opera" }),
    });
    expect(res.status).toBe(200);
    const body = await json(res);
    expect(body.year).toBe(1970);
    expect(body.genre).toBe("Space Opera");
    expect(body.title).toBe("Dune Updated");
  });

  it("returns 400 when a provided field is invalid", async () => {
    const res = await fetch(`${BASE}/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "" }),
    });
    expect(res.status).toBe(400);
    const verify = await fetch(`${BASE}/1`);
    const body = await json(verify);
    expect(body.title).toBe("Dune Updated");
  });

  it("returns 404 for a non-existent id", async () => {
    const res = await fetch(`${BASE}/9999`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Ghost" }),
    });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /books/:id", () => {
  it("deletes the book and returns 204", async () => {
    const res = await fetch(`${BASE}/2`, { method: "DELETE" });
    expect(res.status).toBe(204);
  });

  it("returns 404 after deletion", async () => {
    const res = await fetch(`${BASE}/2`);
    expect(res.status).toBe(404);
  });

  it("returns 404 for a non-existent id", async () => {
    const res = await fetch(`${BASE}/9999`, { method: "DELETE" });
    expect(res.status).toBe(404);
  });
});
