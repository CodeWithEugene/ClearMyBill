export const SITE = {
  name: "ClearMyBill",
  url: "https://clearmybill.codewitheugene.top",
  tagline: "Fundraise for a hospital bill. Every shilling goes straight to the hospital.",
  description:
    "ClearMyBill lets Kenyan families fundraise for hospital bills on Solana. Donations are held in an on-chain escrow that can only pay the hospital, or refund donors.",
  repo: "https://github.com/CodeWithEugene/ClearMyBill",
  explorer: "https://explorer.solana.com",
  locale: "en_KE",
  // Program ID is filled in after the devnet deploy (see server/README.md).
  programId: process.env.NEXT_PUBLIC_PROGRAM_ID ?? "",
};

export const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/donors", label: "Donors" },
  { href: "/hospitals", label: "Hospitals" },
  { href: "/developers", label: "Developers" },
  { href: "/transparency", label: "Transparency" },
];

export const FOOTER_NAV = [
  { title: "Product", links: [
    { href: "/how-it-works", label: "How it works" },
    { href: "/families", label: "For families" },
    { href: "/donors", label: "For donors" },
    { href: "/hospitals", label: "For hospitals" },
  ] },
  { title: "Open", links: [
    { href: "/transparency", label: "Transparency" },
    { href: "/developers", label: "Developers" },
    { href: SITE.repo, label: "GitHub" },
    { href: "/llms.txt", label: "llms.txt" },
  ] },
  { title: "Company", links: [
    { href: "/about", label: "About" },
    { href: "/trust", label: "Security & privacy" },
    { href: "/faq", label: "FAQ" },
  ] },
  { title: "Legal", links: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ] },
];

export type Faq = { q: string; a: string };

/** FAQs: rendered on pages, emitted as FAQPage JSON-LD, and listed in llms.txt. `a` may hold simple HTML links. */
export const FAQ: Record<"families" | "donors" | "hospitals" | "general", Faq[]> = {
  general: [
    { q: "What is ClearMyBill?", a: "ClearMyBill is an open-source web app for fundraising for hospital bills in Kenya. A family photographs the bill, ClearMyBill reads and checks it, and anyone can chip in USDC, a digital dollar. The money is held on the Solana blockchain in an escrow that can only pay that hospital's verified wallet, or refund donors." },
    { q: "Where does my money go?", a: "Straight to the hospital, or back to you. Each bill has its own escrow account on Solana. The program behind it can only send funds to the hospital's registered payout wallet, or refund each donor if the hospital never confirms the bill. Nobody else can move the money, not the family, not ClearMyBill. <a href=\"/trust\">How the guarantee works</a>." },
    { q: "Is this real money?", a: "Not yet. ClearMyBill is a hackathon prototype running on Solana devnet, a test network where tokens have no value. It is not a licensed payment or fundraising service. Mainnet and payouts in shillings come after the hackathon." },
    { q: "What does ClearMyBill charge?", a: "Nothing for families or donors. The plan is a small, visible fee charged to hospitals on funds they receive, which costs them less than chasing unpaid bills. During the hackathon there are no fees at all." },
  ],
  families: [
    { q: "What do I need to start a fundraiser?", a: "A photo of the hospital bill and a phone. Sign in with Google or a Solana wallet, upload the bill, check what we read, and share the link. It takes a few minutes." },
    { q: "What if the hospital isn't on ClearMyBill yet?", a: "Your fundraiser waits until the hospital joins the registry and confirms the bill. We invite the hospital for you. Donors can still give while you wait, and every gift is refunded automatically if the hospital never confirms." },
    { q: "Will my medical details be public?", a: "No. The bill image is stored privately and deleted 30 days after the bill is settled. Public pages show the hospital, the amounts and the story you approve. Names are masked, and no diagnosis is ever required or put on the blockchain. <a href=\"/trust\">Privacy details</a>." },
  ],
  donors: [
    { q: "How do I know the bill is real?", a: "Three checks. ClearMyBill reads the bill and flags anything that doesn't add up. The hospital must be in our verified registry. And the hospital itself confirms the bill with its own wallet before any money can be released to it." },
    { q: "Can I give from outside Kenya?", a: "Yes. You give USDC, a digital dollar, from anywhere. Sign in with Google to get a wallet without a seed phrase, or connect Phantom or Solflare. Fees on Solana are a fraction of a cent." },
    { q: "What happens if the hospital never confirms?", a: "Your gift is refunded. If the bill isn't confirmed before its deadline, or the family cancels it, every donor can claim their full contribution back from the escrow." },
  ],
  hospitals: [
    { q: "How does a hospital get paid?", a: "Join the registry once with a payout wallet. When a family fundraises for one of your bills, you confirm it from the hospital console. Whenever there is money in the bill's escrow, you release it, and it goes straight to your payout wallet." },
    { q: "Do we have to hold crypto?", a: "During the hackathon, payouts are devnet USDC. For launch, we plan to work with a licensed Kenyan partner so hospitals receive shillings." },
  ],
};

export const ALL_FAQS: Faq[] = [...FAQ.general, ...FAQ.families, ...FAQ.donors, ...FAQ.hospitals];

/** Kiswahili versions of the homepage FAQs, in the same order, for /sw. */
export const FAQ_SW: Faq[] = [
  { q: "ClearMyBill ni nini?", a: "ClearMyBill ni app ya wavuti, ya chanzo huria, ya kuchangisha pesa za bili za hospitali nchini Kenya. Familia inapiga picha ya bili, ClearMyBill inaisoma na kuikagua, na yeyote anaweza kuchangia USDC, dola ya kidijitali. Pesa zinashikiliwa kwenye blockchain ya Solana katika amana (escrow) inayoweza tu kulipa pochi iliyothibitishwa ya hospitali hiyo, au kuwarudishia wachangiaji." },
  { q: "Pesa zangu zinaenda wapi?", a: "Moja kwa moja hospitalini, au zinarudi kwako. Kila bili ina akaunti yake ya amana kwenye Solana. Programu inayoiendesha inaweza tu kutuma pesa kwenye pochi ya malipo iliyosajiliwa ya hospitali, au kumrudishia kila mchangiaji iwapo hospitali haitathibitisha bili. Hakuna mwingine anayeweza kuzigusa pesa hizo: si familia, wala ClearMyBill. <a href=\"/trust\">Jinsi hakikisho linavyofanya kazi</a> (kwa Kiingereza)." },
  { q: "Nitajuaje kwamba bili ni ya kweli?", a: "Kuna ukaguzi wa hatua tatu. ClearMyBill inasoma bili na kuonyesha chochote kisichojumlika sawasawa. Hospitali lazima iwe kwenye sajili yetu iliyothibitishwa. Na hospitali yenyewe inathibitisha bili kwa pochi yake kabla pesa yoyote haijaachiliwa kwake." },
  { q: "Nahitaji nini ili kuanzisha harambee?", a: "Picha ya bili ya hospitali na simu tu. Ingia kwa Google au kwa pochi ya Solana, pakia bili, hakiki tulichosoma, kisha shiriki kiungo. Inachukua dakika chache." },
  { q: "Naweza kuchangia nikiwa nje ya Kenya?", a: "Ndiyo. Unachangia USDC, dola ya kidijitali, ukiwa popote duniani. Ingia kwa Google upate pochi bila kuhitaji seed phrase, au unganisha Phantom au Solflare. Ada kwenye Solana ni sehemu ndogo tu ya senti." },
  { q: "Hizi ni pesa halisi?", a: "Bado. ClearMyBill ni mfano wa hackathon unaoendeshwa kwenye Solana devnet, mtandao wa majaribio ambapo tokeni hazina thamani yoyote. Si huduma ya malipo wala ya uchangishaji yenye leseni. Mainnet na malipo kwa shilingi yatakuja baada ya hackathon." },
];

/** Demo data shown in product mock-ups. The hospital is fictional. */
export const DEMO = {
  hospital: "Uhai Community Hospital",
  invoice: "UCH-2026-018442",
  totalKes: 382450,
  targetUsdc: 2964.73,
  raisedUsdc: 2051.4,
  donors: 42,
  kesPerUsdc: 129,
};

export const strip = (html: string) => html.replace(/<[^>]+>/g, "");
