import { Faq } from "@/components/Faq";
import { PageHero } from "@/components/PageHero";
import { JsonLd, breadcrumbSchema, faqSchema, pageMeta } from "@/lib/seo";
import { ALL_FAQS, FAQ } from "@/lib/site";

export const metadata = pageMeta({
  title: "FAQ: hospital bill fundraising on ClearMyBill",
  description: "Answers for families, donors and hospitals: where the money goes, how bills are checked, refunds, privacy, fees and giving from abroad.",
  path: "/faq",
});

const groups = [
  { id: "general", title: "The basics", items: FAQ.general },
  { id: "families", title: "For families", items: FAQ.families },
  { id: "donors", title: "For donors", items: FAQ.donors },
  { id: "hospitals", title: "For hospitals", items: FAQ.hospitals },
];

export default function FaqPage() {
  return (
    <>
      <JsonLd data={[faqSchema(ALL_FAQS), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }])]} />
      <PageHero eyebrow="FAQ" title={<>Straight <span className="hl">answers</span>.</>} lead="Everything families, donors and hospitals ask us, in one place." />
      <section className="pb-[clamp(64px,9vw,128px)]">
        <div className="wrap grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="FAQ sections" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:grid">
              {groups.map((g) => <li key={g.id}><a href={`#${g.id}`} className="chip chip-soft no-underline">{g.title}</a></li>)}
            </ul>
          </nav>
          <div className="grid gap-16">
            {groups.map((g) => (
              <section key={g.id} id={g.id} className="scroll-mt-28">
                <h2 className="text-[clamp(26px,2.6vw,36px)]">{g.title}</h2>
                <div className="[&_.faq]:mx-0 [&_.faq]:max-w-none"><Faq items={g.items} name={g.id} /></div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
