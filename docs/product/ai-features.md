# AI features

Claude does the reading and checking. Solana does the holding and paying. **The AI never signs a transaction and never moves money.** Every AI output is shown to a person, who confirms or edits it.

All calls go through the API (`server/api/src/ai/`). The browser never sees the Anthropic key.

## Model and cost

- Default model: `claude-haiku-5-5`, set in one place (`server/api/src/ai/model.ts`).
- Responses use structured JSON output, validated with Zod. A response that fails validation is retried once, then the user enters the fields by hand.
- Rate limits: 10 bill reads per wallet per hour, 30 per IP per hour.

## 1. Bill reader

**Input:** one bill image or PDF.
**Output:**

```json
{
  "facility_name": "Mbagathi County Hospital",
  "invoice_number": "INV-2026-018442",
  "invoice_date": "2026-11-26",
  "patient_name": "J*** K***",
  "currency": "KES",
  "total": 382450,
  "line_items": [{ "description": "Ward charges (6 days)", "amount": 54000 }],
  "confidence": { "facility_name": 0.96, "total": 0.99 },
  "red_flags": ["Line items add up to KSh 372,450, not the KSh 382,450 total"]
}
```

The patient name is masked before it's stored. The full name is never saved.

**Red flags Claude checks for:**
- Line items that don't add up to the total
- A missing invoice number, date or facility name
- A date in the future, or more than 90 days old
- Signs of editing (mismatched fonts, overlapping text)
- A facility name that doesn't match the registry entry the family picks

Red flags are warnings. The family must acknowledge them, and they are shown to the hospital when it confirms. The hospital's confirmation is the real check.

## 2. Hospital verification agent

**Input:** the facility name from the bill.
**Steps:**
1. Look up the on-chain registry (exact and fuzzy match).
2. Use Firecrawl to search public registers, such as the Kenya Medical Practitioners and Dentists Council (KMPDC) facility list and the Social Health Authority (SHA) contracted facilities list.
3. Claude compares the results and returns a verdict: `registry_match`, `public_register_only` or `not_found`, with the evidence and links.

Results are cached in the database for 7 days, and checks are limited per caller per hour, which keeps Firecrawl inside its free plan of 1,000 credits a month.

To verify: the exact URLs and formats of the KMPDC and SHA lists.

## 3. Story writer

**Input:** the confirmed bill fields and a few lines from the family.
**Output:** a story of under 120 words in English and in Swahili, plus a WhatsApp message with the link.

Rules in the prompt: no diagnosis unless the family typed it, no full names, no urgency tricks, and always state that the money goes straight to the hospital.

## 4. Ask about this bill (stretch)

A donor on a bill page asks "What's the biggest charge?" or "Is this hospital verified?". Claude answers from the bill's public fields and on-chain state only.

## Why this counts as an agentic app

The hackathon's agentic track asks for projects where AI and Solana each do real work. Here Claude makes on-chain giving safer (reading bills, flagging fraud, checking the hospital before any money moves), and Solana enforces what the AI can't: where the money is allowed to go.
