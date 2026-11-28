import { AuthLayout } from "@/components/AuthLayout";
import { AuthPanel } from "@/components/AuthPanel";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  // Sign-up stays indexable (the app layout defaults to noindex).
  robots: { index: true, follow: true },
  ...pageMeta({
    title: "Create an account: start a fundraiser or give",
    description: "Create a free ClearMyBill account with Google, email, Phantom or Solflare. No password and no seed phrase. Start a hospital bill fundraiser, give to one, or join as a hospital.",
    path: "/sign-up",
  }),
};

export default function SignUp() {
  return <AuthLayout><AuthPanel mode="sign-up" /></AuthLayout>;
}
