import { DEMO } from "@/lib/site";

const usd = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** A live HTML mock-up of a public bill page inside a flat phone frame (always light, like the app). */
export function PhoneBill({ raised = DEMO.raisedUsdc, confirmed = true }: { raised?: number; confirmed?: boolean }) {
  const pct = Math.min(100, Math.round((raised / DEMO.targetUsdc) * 100));
  return (
    <div className="mx-auto w-[300px] shrink-0 rounded-[48px] border-[12px] border-ink bg-white text-ink [color-scheme:light]" aria-hidden="true">
      <div className="flex items-center justify-between px-6 pt-3 text-[13px] font-bold">
        <span>9:41</span>
        <span className="h-[22px] w-[84px] rounded-full bg-ink" />
        <span>100%</span>
      </div>
      <div className="px-5 pb-6 pt-4">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/clearmybill-mark.svg" alt="" width={26} height={26} />
          <span className="text-[13px] font-bold text-[#5B5B6B]">Bill {DEMO.invoice}</span>
        </div>
        <p className="mt-4 text-[20px] font-extrabold leading-tight tracking-tight">{DEMO.hospital}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-indigo px-2.5 py-1 text-[11px] font-bold text-white">✓ Verified hospital</span>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${confirmed ? "bg-lime text-ink" : "bg-[#F5F5F8] text-[#5B5B6B]"}`}>
            {confirmed ? "✓ Confirmed by hospital" : "Waiting for hospital"}
          </span>
        </div>
        <div className="mt-5 rounded-[20px] bg-[#F5F5F8] p-4">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[#5B5B6B]">Raised</p>
          <p className="num mt-1 text-[28px] font-extrabold tracking-tight">{usd(raised)} <span className="text-[14px]">USDC</span></p>
          <p className="num text-[12px] text-[#5B5B6B]">of {usd(DEMO.targetUsdc)} · KSh {DEMO.totalKes.toLocaleString("en-KE")}</p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-[12px] font-bold">{DEMO.donors} donors · {pct}%</p>
        </div>
        <ul className="mt-4 grid gap-2 text-[12px]">
          {[["Amina · London", "50.00"], ["Brian · Doha", "120.00"], ["Wanjiku · Nairobi", "15.50"]].map(([who, amt]) => (
            <li key={who} className="flex justify-between border-b border-[#E6E6EE] pb-2"><span className="font-semibold">{who}</span><span className="num font-bold">+{amt}</span></li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-[#5B5B6B]">🔒 Can only be paid to {DEMO.hospital}</p>
        <div className="mt-4 grid h-12 place-items-center rounded-full bg-indigo text-[15px] font-bold text-white">Give</div>
      </div>
    </div>
  );
}
