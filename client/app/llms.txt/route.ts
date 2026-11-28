import { llmsTxt } from "@/lib/llms";

export function GET() {
  return new Response(llmsTxt(false), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
