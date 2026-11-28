import { SITE } from "@/lib/site";

const CREDITS: { title: string; detail: string; href?: string }[] = [
  { title: "Assistant Research and Technical Officer, AHADI", detail: "Applied Health Analytics for Delivery and Innovation: an Africa-focused health data and analytics organisation whose collaborators include the WHO African Regional Office and Africa CDC.", href: "https://www.appliedhealthanalytics.org/our-team" },
  { title: "CTO, MediBora", detail: "An AI maternal health platform for East Africa that won the U.S.–Kenya Stars of Innovation AI Challenge." },
  { title: "Built MediTrust", detail: "A healthcare financing gateway on openIMIS, for the openIMIS Digital Health Financing Hackathon 2026." },
  { title: "Nairobi", detail: "BSc Mathematics and Computer Science (JKUAT); MSc Artificial Intelligence in progress (Open University of Kenya)." },
];

/** Founder section for /about: why this person, for this problem. */
export function Founder() {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Eugene Mutembei",
    jobTitle: "Founder, ClearMyBill",
    address: { "@type": "PostalAddress", addressLocality: "Nairobi", addressCountry: "KE" },
    sameAs: ["https://www.linkedin.com/in/eugene-mutembei/", "https://github.com/CodeWithEugene", "https://www.appliedhealthanalytics.org/our-team"],
    worksFor: [
      { "@type": "Organization", name: SITE.name, url: SITE.url },
      { "@type": "Organization", name: "Applied Health Analytics for Delivery and Innovation (AHADI)", url: "https://www.appliedhealthanalytics.org" },
    ],
  };
  return (
    <section className="section band-surface" aria-labelledby="founder">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <div className="wrap">
        <p className="eyebrow text-center">Who built it</p>
        <h2 id="founder" className="mx-auto max-w-[22ch] text-center">Built by someone who works on <span className="hl">health data</span> in Kenya.</h2>
        <p className="lead center mt-5 text-center">
          Eugene Mutembei is a Nairobi software engineer who builds health technology for Kenyan patients and for the systems that pay for their care.
        </p>
        <ul className="mt-12 grid gap-5 md:grid-cols-2">
          {CREDITS.map((c) => (
            <li key={c.title} className="card bg-canvas">
              <h3 className="text-[20px]">{c.href ? <a href={c.href} rel="noopener" className="underline-offset-4 hover:underline">{c.title}</a> : c.title}</h3>
              <p className="mt-2 text-muted">{c.detail}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3" aria-label="Contact Eugene">
          <li><a href="https://www.linkedin.com/in/eugene-mutembei/" className="arrow-link" rel="noopener">LinkedIn</a></li>
          <li><a href="https://github.com/CodeWithEugene" className="arrow-link" rel="noopener">GitHub</a></li>
          <li><a href="mailto:eugenegabriel.ke@gmail.com" className="arrow-link">eugenegabriel.ke@gmail.com</a></li>
          <li><a href="tel:+254746152008" className="arrow-link">+254 746 152 008</a></li>
        </ul>
      </div>
    </section>
  );
}
