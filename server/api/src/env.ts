import { createApp } from "./create-app.js";
import { claudeBillReader, claudeStoryWriter } from "./adapters/claude.js";
import { firecrawlRegisters } from "./adapters/firecrawl.js";
import { memoryStore } from "./adapters/memory.js";
import { supabaseStore } from "./adapters/supabase.js";

/** Builds the app from environment variables. Missing optional services degrade, never crash. */
export function appFromEnv(env: NodeJS.ProcessEnv = process.env) {
  const store = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
    ? supabaseStore(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
    : (console.warn("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set: using an in-memory store (data is lost on restart)"), demoMemoryStore());
  const registers = env.FIRECRAWL_API_KEY
    ? firecrawlRegisters(env.FIRECRAWL_API_KEY)
    : (console.warn("FIRECRAWL_API_KEY not set: public register checks return no evidence"), { search: async () => [] });
  return createApp({
    store,
    reader: claudeBillReader(),
    registers,
    writer: claudeStoryWriter(),
    now: () => new Date(),
    limits: { aiPerHour: Number(env.AI_PER_HOUR ?? 10) },
  });
}

function demoMemoryStore() {
  const s = memoryStore();
  s.addFacility({ pubkey: "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw", name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042", county: "Nairobi", payoutWallet: "4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw" });
  return s;
}
