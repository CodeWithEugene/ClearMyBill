import Firecrawl from "@mendable/firecrawl-js";
import type { Evidence, RegisterSearch } from "../ports.js";

// Public Kenyan health registers: the medical council's facility list, the Social Health Authority, the Ministry of Health.
const REGISTER_DOMAINS = ["kmpdc.go.ke", "sha.go.ke", "health.go.ke"];

export function firecrawlRegisters(apiKey: string): RegisterSearch {
  const fc = new Firecrawl({ apiKey });
  return {
    async search(facilityName) {
      const data = await fc.search(`"${facilityName}" health facility Kenya`, { includeDomains: REGISTER_DOMAINS, limit: 5 });
      return (data.web ?? []).flatMap((r): Evidence[] => {
        const url = "url" in r && typeof r.url === "string" ? r.url : undefined;
        if (!url) return [];
        const title = "title" in r && typeof r.title === "string" ? r.title : "";
        const description = "description" in r && typeof r.description === "string" ? r.description : "";
        return [{ source: new URL(url).hostname, url, match: (title || description).slice(0, 200) }];
      });
    },
  };
}
