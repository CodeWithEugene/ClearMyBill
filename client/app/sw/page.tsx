import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/Faq";
import { HeroFilm } from "@/components/HeroFilm";
import { PhoneBill } from "@/components/PhoneBill";
import { JsonLd, faqSchema, pageMeta } from "@/lib/seo";
import { DEMO, FAQ_SW } from "@/lib/site";

const meta = pageMeta({
  title: "Harambee ya bili ya hospitali, pesa moja kwa moja hospitalini",
  description:
    "Familia za Kenya huchangisha pesa za bili za hospitali kupitia ClearMyBill. Kila mchango unashikiliwa kwenye Solana na unaweza tu kulipa hospitali, au unarudi kwako. Ni bure kwa familia na wachangiaji.",
  path: "/sw",
});

export const metadata: Metadata = {
  ...meta,
  alternates: { canonical: "/sw", languages: { "en-KE": "/", "sw-KE": "/sw" } },
  openGraph: { ...meta.openGraph, locale: "sw_KE" },
};

const compare = [
  ["Pesa zinakotua", "Namba ya M-Pesa ya mtu binafsi", "Amana inayoweza kulipa hospitali pekee"],
  ["Uthibitisho kwamba bili ni ya kweli", "Picha kwenye kikundi cha WhatsApp", "Inasomwa na kukaguliwa, kisha inathibitishwa na hospitali yenyewe"],
  ["Bili moja kuchangishiwa mara mbili", "Rahisi", "Haiwezekani: amana moja kwa kila ankara"],
  ["Kuchanga ukiwa ng'ambo", "Ada za kutuma na kusubiri", "Sekunde chache, kwa sehemu ndogo ya senti"],
  ["Hospitali isipothibitisha", "Pesa zinabaki kwa mratibu", "Kila mchangiaji anarudishiwa pesa zake"],
];

export default function Nyumbani() {
  return (
    <div lang="sw">
      <JsonLd data={{ ...faqSchema(FAQ_SW), inLanguage: "sw-KE" }} />

      {/* HERO */}
      <section className="flex min-h-[calc(100svh-var(--header-h))] flex-col justify-center pt-12 sm:pt-16">
        <div className="wrap center text-center">
          <Link href="/about" className="chip chip-soft no-underline">
            <span className="chip chip-lime px-2.5 py-0.5 text-xs">Mpya</span> Imejengwa Dev3pack 2026 · iko hewani kwenye Solana devnet →
          </Link>
          <h1 className="mx-auto mt-6 max-w-[18ch]">
            Harambee ya bili ya hospitali. Pesa zinaenda <span className="hl">moja kwa moja</span> hospitalini.
          </h1>
          <p className="lead center mt-6">
            Piga picha ya bili. Sisi tunaikagua. Ndugu na marafiki popote walipo wanachangia, na kila shilingi inafungiwa ili iweze tu kulipa hospitali, au iwarudie wao.
          </p>
          <div className="btn-row center mt-8">
            <Link href="/sign-up" className="btn btn-primary">Anzisha harambee</Link>
            <Link href="/how-it-works" className="btn btn-ghost">Ona jinsi inavyofanya kazi</Link>
          </div>
          <p className="mt-5 text-sm text-muted">Bure kwa familia na wachangiaji. Huu ni mfano wa majaribio kwenye Solana devnet: hakuna pesa halisi zinazotumwa bado.</p>
          <p className="mt-2 text-sm"><Link href="/" hrefLang="en" lang="en" className="text-muted underline">English</Link></p>
        </div>
        <div lang="en" className="wrap mt-12 pb-4">
          <HeroFilm />
        </div>
      </section>

      {/* JIBU + TAKWIMU */}
      <section className="section-tight">
        <div className="wrap grid gap-10">
          <p className="answer mx-auto">
            <strong>ClearMyBill ni nini?</strong>
            ClearMyBill ni njia kwa familia za Kenya kuchangisha pesa za bili ya hospitali, ambapo pesa zinaweza kufika hospitalini pekee. Kila bili inapata akaunti yake ya amana (escrow) kwenye blockchain ya Solana. Wachangiaji hutoa USDC, dola ya kidijitali, kutoka popote duniani. Hospitali inathibitisha bili na kupokea pesa moja kwa moja. Isipothibitisha, kila mchangiaji anarudishiwa pesa zake.
          </p>
          <ul className="stats" aria-label="ClearMyBill kwa ufupi">
            <li><b>100%</b><span>ya kila mchango hufika hospitalini au hurudi kwako</span></li>
            <li><b>&lt;1¢</b><span>ada ya mtandao kwa kila mchango kwenye Solana</span></li>
            <li><b>Kiungo 1</b><span>cha kushiriki kwenye vikundi vyako vya WhatsApp</span></li>
            <li><b>0</b><span>watu wanaoweza kuelekeza pesa kwingine, hata sisi</span></li>
          </ul>
        </div>
      </section>

      {/* TATIZO */}
      <section className="section band">
        <div className="wrap grid-2">
          <div>
            <p className="eyebrow">Changamoto ya harambee</p>
            <h2>Kila mtu anachanga. Hakuna anayeweza <span className="hl">kuona</span> pesa zinakoenda.</h2>
            <p className="lead mt-5">
              Bili ikizidi uwezo wa familia, Wakenya hushikana mkono. Lakini harambee ya WhatsApp inategemea uaminifu tu: pesa zinaingia kwenye M-Pesa ya mtu mmoja, maombi feki yenye picha zilizoibwa yanasambaa, na jamaa walio ng&apos;ambo wanasubiri pesa walizotuma bila uthibitisho wowote wa zinakoishia.
            </p>
            <p className="mt-4 text-sm text-[#C9C5FF]">
              Matatizo ya afya ndiyo mshtuko unaoripotiwa zaidi na kaya za Kenya (<a href="https://www.centralbank.go.ke/wp-content/uploads/2024/12/2024-FINACCESS-HOUSEHOLD-SURVEY-MAIN-REPORT.pdf" className="underline" rel="noopener">FinAccess 2024</a>). Baadhi ya hospitali bado zinazuilia miili kwa sababu ya bili ambazo hazijalipwa, miezi kadhaa baada ya Mahakama Kuu kuamua kwamba ni kinyume cha Katiba (<a href="https://www.standardmedia.co.ke/counties/article/2001551873/kin-grief-as-hospitals-defy-court-ban-on-detaining-bodies-over-bills" className="underline" rel="noopener">The Standard, 2026</a>).
            </p>
            <Link href="/how-it-works" className="btn btn-lime mt-8">Jinsi ClearMyBill inavyotatua hili</Link>
          </div>
          <div className="table-wrap border-white/15">
            <table>
              <caption className="visually-hidden">Harambee ya WhatsApp na M-Pesa ikilinganishwa na ClearMyBill</caption>
              <thead>
                <tr><th scope="col" className="!bg-white/10 !text-[#E3E1FF]"> </th><th scope="col" className="!bg-white/10 !text-[#E3E1FF]">Harambee ya WhatsApp</th><th scope="col" className="!bg-white/10 !text-lime">ClearMyBill</th></tr>
              </thead>
              <tbody>
                {compare.map(([row, old, cmb]) => (
                  <tr key={row} className="[&>*]:border-white/15">
                    <th scope="row" className="!bg-transparent !text-[13px] !normal-case !tracking-normal text-white">{row}</th>
                    <td className="text-[#C9C5FF]">{old}</td>
                    <td className="font-semibold text-white">{cmb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* VIPENGELE */}
      <section className="section">
        <div className="wrap grid gap-[clamp(64px,8vw,112px)]">
          <div className="grid-2">
            <div>
              <p className="eyebrow">Kabla mtu yeyote hajachanga</p>
              <h2>Piga picha ya bili. Sisi tunaikagua.</h2>
              <p className="lead mt-5">ClearMyBill inasoma jina la hospitali, namba ya ankara, jumla na kila kipengele kutoka kwenye picha, kisha inaonyesha chochote kisichojumlika sawasawa. Wewe unarekebisha palipokosewa, na hospitali inathibitisha yaliyobaki.</p>
              <Link href="/families" className="arrow-link mt-6">Kwa familia <span aria-hidden="true">→</span></Link>
            </div>
            <div className="card card-ink">
              <div className="flex items-center justify-between gap-3">
                <b className="text-lg">Haya ndiyo tuliyosoma</b>
                <span className="chip chip-lime">✓ Bili imekaguliwa</span>
              </div>
              <dl className="mt-6 grid gap-0 text-[15px]">
                {[["Hospitali", DEMO.hospital], ["Ankara", DEMO.invoice], ["Tarehe", "26 Nov 2026"], ["Malipo ya wodi (siku 6)", "KSh 54,000"], ["Upasuaji na thieta", "KSh 228,000"], ["Jumla", `KSh ${DEMO.totalKes.toLocaleString("en-KE")}`]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-white/10 py-3"><dt className="text-[#A1A1B0]">{k}</dt><dd className="num m-0 text-right font-bold">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-sm font-semibold text-[#4ADE80]">✓ Vipengele vinajumlika sawa · ✓ Hospitali imo kwenye sajili</p>
            </div>
          </div>

          <div className="grid-2 flip">
            <div>
              <p className="eyebrow">Pesa zinapoingia</p>
              <h2>Zimefungiwa hospitali.</h2>
              <p className="lead mt-5">Kila bili inapata amana yake kwenye Solana. Programu inayoiendesha ina njia mbili tu za kutoa pesa: kwenda kwenye pochi ya malipo iliyothibitishwa ya hospitali, au kurudi kwa kila mchangiaji. Jisomee msimbo wewe mwenyewe.</p>
              <Link href="/trust" className="arrow-link mt-6">Jinsi hakikisho linavyofanya kazi <span aria-hidden="true">→</span></Link>
            </div>
            <div className="card card-lime">
              <span className="chip chip-ink">🔒 Amana ya {DEMO.invoice}</span>
              <p className="mt-6 text-[clamp(28px,3vw,40px)] font-extrabold tracking-tight num">{DEMO.raisedUsdc.toLocaleString("en-US", { minimumFractionDigits: 2 })} USDC zimeshikiliwa</p>
              <p className="mt-6 text-sm font-bold uppercase tracking-wider">Pesa zinaweza kwenda tu kwa</p>
              <ul className="mt-3 grid gap-2 text-[16px] font-semibold">
                <li className="flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3"><span>{DEMO.hospital}</span><span className="mono text-sm">7xKp…f2Qa</span></li>
                <li className="flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3"><span>Kurudi kwa kila mchangiaji</span><span className="text-sm">isipothibitishwa</span></li>
              </ul>
            </div>
          </div>

          <div className="grid-3">
            <article className="card grid content-start gap-4">
              <h3>Changia ukiwa popote</h3>
              <p className="text-muted">Ingia kwa Google upate pochi bila kuhitaji seed phrase, au unganisha Phantom au Solflare. Uwe Doha, London au Kisumu: ni suala la sekunde.</p>
              <Link href="/donors" className="btn btn-primary mt-2 justify-self-start">Kwa wachangiaji</Link>
            </article>
            <article className="card card-indigo grid content-start gap-4">
              <h3>Kurudishiwa pesa ni sehemu ya mfumo</h3>
              <p className="text-[#E3E1FF]">Hospitali isipothibitisha bili, au familia ikiifuta, kila mchangiaji anadai mchango wake wote kutoka kwenye amana.</p>
              <Link href="/faq" className="btn btn-lime mt-2 justify-self-start">Soma maswali yote</Link>
            </article>
            <article className="card grid content-start gap-4">
              <h3>Wazi na inathibitishika</h3>
              <p className="text-muted">Programu ya Solana, app na API ni chanzo huria. Kila mchango na kila malipo ni muamala wa umma ambao mtu yeyote anaweza kukagua.</p>
              <Link href="/developers" className="btn btn-primary mt-2 justify-self-start">Kwa wasanidi programu</Link>
            </article>
          </div>
        </div>
      </section>

      {/* JINSI INAVYOFANYA KAZI */}
      <section className="section band">
        <div className="wrap">
          <p className="eyebrow center text-center">Jinsi inavyofanya kazi</p>
          <h2 className="center text-center">Lipa bili kwa hatua <span className="hl hl-white">nne</span></h2>
          <ol className="steps">
            <li><b>Piga picha ya bili</b><span>Tunaisoma na kuikagua kwa sekunde chache.</span></li>
            <li><b>Hospitali inathibitisha</b><span>Kwa pochi yake yenyewe, ili wachangiaji wajue ni ya kweli.</span></li>
            <li><b>Shiriki kiungo kimoja</b><span>Familia na marafiki wanachanga kutoka popote.</span></li>
            <li><b>Hospitali inalipwa</b><span>Moja kwa moja kutoka kwenye amana. Bili imelipwa.</span></li>
          </ol>
          <div className="btn-row center mt-10"><Link href="/how-it-works" className="btn btn-ghost">Maelezo kamili, hatua kwa hatua</Link></div>
        </div>
      </section>

      {/* MASWALI */}
      <section className="section">
        <div className="wrap">
          <div className="center text-center">
            <p className="eyebrow">Maswali ya kawaida</p>
            <h2>Maswali</h2>
            <p className="lead center mt-4">Majibu ya moja kwa moja kuhusu pesa zinakoenda, jinsi bili zinavyokaguliwa na gharama yake. Zaidi kwenye <Link href="/faq" className="arrow-link">maswali yote (kwa Kiingereza) <span aria-hidden="true">→</span></Link></p>
          </div>
          <Faq items={FAQ_SW} />
        </div>
      </section>

      {/* WITO */}
      <section className="band mb-[clamp(48px,6vw,88px)] overflow-hidden">
        <div className="wrap">
          <div className="grid items-center gap-10 pt-[clamp(48px,7vw,96px)] lg:grid-cols-[1.2fr_1fr]">
            <div className="pb-[clamp(48px,7vw,96px)]">
              <p className="eyebrow">Bure kwa familia na wachangiaji</p>
              <h2>Tulipe bili. <span className="hl">Pamoja.</span></h2>
              <p className="lead mt-5">Anzisha harambee kwa dakika chache, au fungua bili uliyotumiwa na mtu kisha uchangie. Kila shilingi inaenda moja kwa moja hospitalini.</p>
              <div className="btn-row mt-8">
                <Link href="/sign-up" className="btn btn-lime">Anzisha harambee</Link>
                <Link href="/donors" className="btn btn-ghost">Nataka kuchangia</Link>
              </div>
            </div>
            <div lang="en" className="-mb-24 self-end lg:justify-self-end"><PhoneBill /></div>
          </div>
        </div>
      </section>
    </div>
  );
}
