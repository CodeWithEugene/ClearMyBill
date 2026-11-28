import { HospitalConsole } from "@/components/app/HospitalConsole";
import { RequireSigner } from "@/components/app/WalletChoices";
import { AppMain, PageHead } from "@/components/app/ui";

export const metadata = { title: "Hospital console" };

export default function HospitalPage() {
  return (
    <AppMain>
      <PageHead eyebrow="Hospital console" title="Confirm bills, release funds" />
      <RequireSigner why="Sign in with your hospital's wallet."><HospitalConsole /></RequireSigner>
    </AppMain>
  );
}
