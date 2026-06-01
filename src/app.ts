import { Hono } from "hono";
import books from "./routes.js";

const app = new Hono();
app.route("/books", books);

export default app;
