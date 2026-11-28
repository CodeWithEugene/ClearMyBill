import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/lib/wallet";

// App screens are personal or per-bill: keep them out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>;
}
