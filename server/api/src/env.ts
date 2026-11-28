import { createApp } from "./create-app.js";
import { rpcChainReader } from "./adapters/chain.js";
import { claudeAsker, claudeAssistant, claudeBillReader, claudeStoryWriter } from "./adapters/claude.js";
import { firecrawlRegisters } from "./adapters/firecrawl.js";
import { memoryStore } from "./adapters/memory.js";
import { neonStore } from "./adapters/neon.js";

/** Builds the app from environment variables. Missing optional services degrade, never crash. */
export function appFromEnv(env: NodeJS.ProcessEnv = process.env) {
  const store = env.DATABASE_URL
    ? neonStore(env.DATABASE_URL)
    : (console.warn("DATABASE_URL not set: using an in-memory store (data is lost on restart)"), demoMemoryStore());
  const registers = env.FIRECRAWL_API_KEY
    ? firecrawlRegisters(env.FIRECRAWL_API_KEY)
    : (console.warn("FIRECRAWL_API_KEY not set: public register checks return no evidence"), { search: async () => [] });
  return createApp({
    store,
    reader: claudeBillReader(),
    registers,
    writer: claudeStoryWriter(),
    asker: claudeAsker(),
    assistant: claudeAssistant(),
    chain: rpcChainReader(env.SOLANA_RPC_URL || "https://api.devnet.solana.com", env.PROGRAM_ID || "EdW819gsRvpXcGXN4wyTZuMqL47uUqxBuEm9cH4NHQq"),
    now: () => new Date(),
    adminWallet: env.ADMIN_WALLET || undefined,
    limits: { aiPerHour: Number(env.AI_PER_HOUR ?? 10), checksPerHour: Number(env.CHECKS_PER_HOUR ?? 20), asksPerHour: Number(env.ASKS_PER_HOUR ?? 20), assistantPerHour: Number(env.ASSISTANT_PER_HOUR ?? 30) },
  });
}

function demoMemoryStore() {
  const s = memoryStore();
  // The devnet demo hospital (fictional): its on-chain Facility account and USDC payout account.
  s.addFacility({ pubkey: "7aCMZgZKn36Q81zqT5xKNS3RL4NpjraG4qsBU62dDZmk", name: "Uhai Community Hospital", registryRef: "KMPDC-DEMO-0042", county: "Nairobi", payoutWallet: "Fzqpy4FoUTVyaRqEqwJqNrdkoUVJAWRHxiBFH4gDuwQx" });
  return s;
}
