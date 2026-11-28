# Architecture

## System overview

```mermaid
flowchart LR
    subgraph Browser["Browser (phone or laptop)"]
        UI["Next.js client<br/>marketing + app"]
        W["Wallet<br/>Pollar or Phantom/Solflare"]
    end
    subgraph Vercel
        API["Hono API<br/>/api/*"]
    end
    subgraph Solana["Solana devnet"]
        P["ClearMyBill program"]
        V["Bill vaults (USDC)"]
    end
    C["Claude API"]
    F["Firecrawl"]
    S["Neon Postgres<br/>via Vercel"]

    UI -- "bill photo, metadata" --> API
    API --> C
    API --> F
    API --> S
    UI -- "build tx" --> W
    W -- "sign + send" --> P
    P --> V
    UI -- "read accounts" --> P
    API -- "read accounts" --> P
```

## Who owns what

| Component | Owns | Never does |
|---|---|---|
| Program | Money and bill status. The only source of truth for funds. | Store personal data |
| API | AI calls, hospital checks, off-chain metadata, public read API | Hold keys that can move user funds |
| Neon Postgres | Bill metadata, private bill images, masked AI output, stories, cached register checks, hospital applications | Decide anything about money |
| Client | UI, building transactions for the user's wallet to sign | Hold secrets |

The only key the server holds is the **admin key**, which can register and switch off hospitals. It can't move funds from any vault. During the hackathon it lives in a local keypair file and is used from scripts, not from the deployed API.

## Hosting and domain

| What | Where |
|---|---|
| Domain | **https://clearmybill.codewitheugene.top** |
| DNS | Cloudflare (`codewitheugene.top` zone). The zone's existing wildcard record already routes `clearmybill` to Vercel, and Vercel verified the domain on 2026-11-28. Optional: a dedicated `clearmybill` CNAME to `7ca9c0ab848d42f9.vercel-dns-016.com`, DNS only, as Halisi uses. |
| Client | Vercel project `clearmybill`, root directory `client/`. Marketing and app served from `/`. |
| API | Vercel project `clearmybill-api`, root directory `server/api/`. The client rewrites `/api/*` to it, so the browser sees one origin and needs no CORS. |
| Program | Solana devnet |

Every push to `main` deploys to production. Every pull request gets a Vercel preview URL.

## Key flows

### Create a bill

```mermaid
sequenceDiagram
    actor Fam as Family
    participant UI as Client
    participant API
    participant AI as Claude
    participant FC as Firecrawl
    participant P as Program
    Fam->>UI: upload bill photo
    UI->>API: POST /api/bills/extract
    API->>AI: read bill (vision)
    AI-->>API: fields + red flags
    API-->>UI: masked fields
    Fam->>UI: review and correct
    UI->>API: POST /api/facilities/verify
    API->>FC: search public registers
    API-->>UI: verdict + evidence
    UI->>API: POST /api/bills (metadata)
    API-->>UI: billId, invoice_hash
    UI->>P: create_bill (signed by family's wallet)
    P-->>UI: Bill PDA + vault
```

### Give, confirm, release

```mermaid
sequenceDiagram
    actor D as Donor
    actor H as Hospital
    participant P as Program
    D->>P: contribute(amount)
    P->>P: vault += amount, Contribution += amount
    H->>P: confirm_bill
    H->>P: release
    P->>H: vault balance → facility payout account
```

## Details

- [solana-program.md](solana-program.md): accounts, instructions, invariants, events
- [api.md](api.md): endpoints
- [data-model.md](data-model.md): Neon Postgres tables
- [security-and-privacy.md](security-and-privacy.md): threats and data protection
