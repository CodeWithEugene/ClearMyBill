import { Dashboard } from "@/components/app/Dashboard";
import { AppMain, PageHead } from "@/components/app/ui";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <AppMain>
      <PageHead eyebrow="Dashboard" title="Your fundraisers and gifts" />
      <Dashboard />
    </AppMain>
  );
}
