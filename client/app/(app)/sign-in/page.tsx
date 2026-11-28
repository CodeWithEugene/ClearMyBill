import { AuthLayout } from "@/components/AuthLayout";
import { AuthPanel } from "@/components/AuthPanel";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({ title: "Sign in", description: "Sign in to ClearMyBill with Google, email, Phantom or Solflare to manage your fundraisers, gifts and refunds.", path: "/sign-in" }),
  robots: { index: false, follow: true },
};

export default function SignIn() {
  return <AuthLayout><AuthPanel mode="sign-in" /></AuthLayout>;
}
