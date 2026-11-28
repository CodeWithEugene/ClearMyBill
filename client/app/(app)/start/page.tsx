import { StartFlow } from "@/components/app/StartFlow";
import { AppMain, PageHead } from "@/components/app/ui";

export const metadata = { title: "Start a fundraiser" };

export default function Start() {
  return (
    <AppMain>
      <PageHead eyebrow="Start a fundraiser" title={<>Clear a <span className="hl">hospital bill</span></>}>
        Seven short steps. The money goes straight to the hospital, never through us.
      </PageHead>
      <StartFlow />
    </AppMain>
  );
}
