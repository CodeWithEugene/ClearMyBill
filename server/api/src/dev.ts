// Local dev server: npm run dev (reads .env via Node's --env-file if you add it to the script).
import { serve } from "@hono/node-server";
import { appFromEnv } from "./env.js";

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: appFromEnv().fetch, port });
console.log(`ClearMyBill API on http://localhost:${port}/api`);
