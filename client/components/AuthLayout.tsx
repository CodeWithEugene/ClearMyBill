import type { ReactNode } from "react";
import { PhoneBill } from "./PhoneBill";

/** Full-screen split: the promise on an indigo panel, the form on the canvas. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <section className="grid min-h-[calc(100svh-var(--header-h))] lg:grid-cols-2">
      <div className="band relative hidden flex-col justify-between overflow-hidden px-[clamp(32px,5vw,80px)] pt-16 lg:flex">
        <div>
          <p className="eyebrow">ClearMyBill</p>
          <p className="max-w-[16ch] text-[clamp(32px,3.4vw,48px)] font-extrabold leading-[1.05] tracking-tight">
            Every shilling goes <span className="hl">straight</span> to the hospital.
          </p>
        </div>
        <div className="-mb-28 mt-12 self-center"><PhoneBill /></div>
      </div>
      <div className="flex items-center px-[var(--gutter)] py-16">{children}</div>
    </section>
  );
}
