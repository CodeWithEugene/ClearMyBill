// Vercel entry: Vercel's Hono support serves the default export of a file that imports hono.
import { Hono } from "hono";
import { appFromEnv } from "./env.js";

const app = new Hono();
app.route("/", appFromEnv());

export default app;
