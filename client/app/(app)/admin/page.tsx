import { AdminConsole } from "@/components/app/AdminConsole";
import { RequireSigner } from "@/components/app/WalletChoices";
import { AppMain, PageHead } from "@/components/app/ui";

export const metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <AppMain>
      <PageHead eyebrow="Admin" title="Hospital registry" />
      <RequireSigner why="Sign in with the admin wallet."><AdminConsole /></RequireSigner>
    </AppMain>
  );
}
