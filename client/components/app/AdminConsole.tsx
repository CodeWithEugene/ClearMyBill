"use client";

import { useCallback, useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { api, type Facility } from "@/lib/api";
import {
  PROGRAM_ID, createUsdcAtaIx, fetchConfig, registerFacilityIx, resolveFacility, setFacilityVerifiedIx, toTx, usdcAta,
  type ConfigAccount, type FacilityAccount,
} from "@/lib/program";
import { useSession } from "@/lib/wallet";
import { TxDialog, errorText } from "./TxDialog";
import { Loading, NotDeployed, Notice, short } from "./ui";
import { isAddress } from "./StartFlow";

type Row = { api: Facility; chain: FacilityAccount | null };

export function AdminConsole() {
  const s = useSession();
  const me = s.publicKey!;
  const [config, setConfig] = useState<ConfigAccount | null | undefined>(undefined);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ authority: "", name: "", registryRef: "" });

  const load = useCallback(async () => {
    setError("");
    try {
      const facilities = await api.facilities();
      if (!PROGRAM_ID) {
        setConfig(null);
        setRows(facilities.map((f) => ({ api: f, chain: null })));
        return;
      }
      setConfig(await fetchConfig());
      setRows(await Promise.all(facilities.map(async (f) => ({ api: f, chain: await resolveFacility(f.pubkey).catch(() => null) }))));
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching on mount is the point
  useEffect(() => { load(); }, [load]);

  if (error) return <Notice tone="danger" live>{error}</Notice>;
  if (config === undefined || !rows) return <Loading />;
  const isAdmin = !!config && config.admin.equals(me);
  const valid = isAddress(form.authority) && form.name.trim().length >= 2 && form.name.length <= 64 && form.registryRef.trim().length >= 2 && form.registryRef.length <= 32;

  return (
    <div className="grid gap-10">
      {!PROGRAM_ID ? <NotDeployed what="Registering and switching off facilities" />
        : !config ? <Notice tone="warn">The program is deployed but not initialised (no Config account).</Notice>
        : !isAdmin && <Notice tone="warn">This wallet isn&apos;t the ClearMyBill admin (<span className="mono">{short(config.admin.toBase58())}</span>). You can look, not act.</Notice>}

      <section className="grid gap-3">
        <h2 className="text-[28px]">Hospital applications</h2>
        {/* shortcut: the API stores applications but has no route to list them yet; add GET /api/admin/applications (admin-signed). */}
        <Notice>Applications are stored by the API, but it doesn&apos;t expose a list yet. Review them in the database, then register the hospital below.</Notice>
      </section>

      <section className="grid gap-3">
        <h2 className="text-[28px]">Registry</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Facility</th><th>Registration</th><th>On-chain</th><th><span className="visually-hidden">Action</span></th></tr></thead>
          <tbody>{rows.map(({ api: f, chain }) => (
            <tr key={f.pubkey}>
              <td><b>{f.name}</b><br /><span className="mono text-sm text-muted">{short(f.pubkey)}</span> · {f.county}</td>
              <td>{f.registryRef}</td>
              <td>{!PROGRAM_ID ? "–" : !chain ? "Not registered" : chain.verified ? "On" : "Switched off"}</td>
              <td>{isAdmin && chain && (
                <TxDialog small primary={false} label={chain.verified ? "Switch off" : "Switch on"} title={`${chain.verified ? "Switch off" : "Switch on"} ${chain.name}?`} onDone={load}
                  build={async () => toTx(await setFacilityVerifiedIx({ admin: me, facility: chain.address, verified: !chain.verified }), me)}
                  description={chain.verified
                    ? <>{chain.name} won&apos;t be able to receive new bills or release funds until it&apos;s switched back on. Money already in escrow stays there.</>
                    : <>{chain.name} can receive new bills and release funds again.</>} />
              )}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>

      {isAdmin && (
        <section className="grid max-w-[560px] gap-4">
          <h2 className="text-[28px]">Register a hospital on-chain</h2>
          {(["authority", "name", "registryRef"] as const).map((k) => (
            <div key={k}>
              <label className="label" htmlFor={`reg-${k}`}>{{ authority: "Hospital wallet", name: "Name (max 64)", registryRef: "Registration number (max 32)" }[k]}</label>
              <input id={`reg-${k}`} className={`input ${k === "authority" ? "mono" : ""}`} value={form[k]} maxLength={k === "authority" ? 44 : k === "name" ? 64 : 32}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </div>
          ))}
          <TxDialog label="Register" title="Register this hospital" disabled={!valid} onDone={() => { setForm({ authority: "", name: "", registryRef: "" }); load(); }}
            build={async () => {
              const authority = new PublicKey(form.authority);
              return toTx([createUsdcAtaIx(me, authority), await registerFacilityIx({ admin: me, authority, payout: usdcAta(authority), name: form.name.trim(), registryRef: form.registryRef.trim() })], me);
            }}
            description={valid ? <>Add <b>{form.name}</b> ({form.registryRef}) to the registry. Its wallet <span className="mono">{short(form.authority)}</span> will confirm bills, and releases go only to that wallet&apos;s USDC account (created now if needed; you pay the rent).</> : null} />
        </section>
      )}
    </div>
  );
}
