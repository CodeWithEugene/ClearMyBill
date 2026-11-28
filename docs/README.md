# ClearMyBill docs

Everything about ClearMyBill that isn't code lives here. Each document covers one thing. When the code and a document disagree, fix whichever is wrong in the same change.

## Start here

| If you want to… | Read |
|---|---|
| Understand the problem | [product/problem.md](product/problem.md) |
| Understand the product | [product/solution.md](product/solution.md) |
| See how the pieces fit | [architecture/README.md](architecture/README.md) |
| Know what to build next | [build-plan.md](build-plan.md) |
| Check the hackathon rules | [hackathon/README.md](hackathon/README.md) |
| Use the colours, type and logo | [branding/README.md](branding/README.md) |

## Structure

```
docs/
├── README.md                     this index
├── decisions.md                  why we chose what we chose (short decision records)
├── build-plan.md                 hour-by-hour plan to the deadline, with cut lines
├── branding/
│   ├── README.md                 colours, contrast, theme tokens, type, logo rules, favicons
│   ├── logo/                     animated 3D logo (HTML), exported animations, PNG and SVG files
│   ├── favicons/                 favicon.ico/svg, Apple and Android icons, web manifest
│   ├── fonts/                    Plus Jakarta Sans (OFL)
│   └── tools/                    scripts that generate every logo file
├── product/
│   ├── problem.md                who we serve and what goes wrong today
│   ├── solution.md               personas, journeys, scope, what's out, business model
│   ├── marketing-site.md         sitemap and the content of every marketing page
│   ├── app-screens.md            every app screen, its states and its actions
│   └── ai-features.md            what Claude does, prompts, guardrails, cost
├── architecture/
│   ├── README.md                 system overview and diagram
│   ├── solana-program.md         accounts, instructions, invariants, events
│   ├── api.md                    every endpoint, request and response
│   ├── data-model.md             Neon Postgres tables
│   └── security-and-privacy.md   threat model, data protection, key handling
└── hackathon/
    ├── README.md                 dates, deadline, rules, judging
    ├── tracks.md                 every track we enter and how we qualify
    ├── submission-checklist.md   what must exist before we press submit
    └── submission.md             form copy, demo video script, judge Q&A
```

## Writing rules

- Plain English. Short sentences. Say what something does, not how great it is.
- Facts about the world (numbers, laws, institutions) need a source link. Put unsourced claims under "To verify".
- Keep each file under 500 lines. Split it if it grows.
- Diagrams use Mermaid, so GitHub renders them.
