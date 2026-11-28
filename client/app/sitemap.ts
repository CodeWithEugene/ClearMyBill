import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
  ["/", 1, "weekly"],
  ["/sw", 0.9, "weekly"],
  ["/how-it-works", 0.9, "monthly"],
  ["/families", 0.9, "monthly"],
  ["/donors", 0.9, "monthly"],
  ["/hospitals", 0.8, "monthly"],
  ["/transparency", 0.8, "daily"],
  ["/developers", 0.8, "weekly"],
  ["/trust", 0.7, "monthly"],
  ["/faq", 0.8, "monthly"],
  ["/about", 0.6, "monthly"],
  ["/sign-up", 0.5, "yearly"],
  ["/privacy", 0.3, "yearly"],
  ["/terms", 0.3, "yearly"],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-11-28");
  return pages.map(([path, priority, changeFrequency]) => ({ url: `${SITE.url}${path}`, lastModified, changeFrequency, priority }));
}
