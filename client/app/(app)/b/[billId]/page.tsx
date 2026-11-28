import { Suspense } from "react";
import { BillView } from "@/components/app/BillView";
import { AppMain, Loading } from "@/components/app/ui";

export const metadata = { title: "Hospital bill fundraiser" };

export default function BillPage({ params }: PageProps<"/b/[billId]">) {
  return (
    <Suspense fallback={<AppMain narrow><Loading label="Loading the bill…" /></AppMain>}>
      <BillView params={params} />
    </Suspense>
  );
}
