import { ApplyForm } from "@/components/app/ApplyForm";
import { AppMain, PageHead } from "@/components/app/ui";

export const metadata = { title: "Apply to join as a hospital" };

export default function ApplyPage() {
  return (
    <AppMain narrow>
      <PageHead eyebrow="For hospitals" title={<>Join the <span className="hl">registry</span></>}>
        Registered hospitals confirm bills and receive funds straight to their own account. We check every application against the public registers.
      </PageHead>
      <ApplyForm />
    </AppMain>
  );
}
