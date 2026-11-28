# API

Hono on Node 22, in `server/api/`. Served at `https://clearmybill.codewitheugene.top/api`. All bodies are JSON unless noted, and validated with Zod. Errors return `{ "error": { "code": "...", "message": "..." } }`.

## Authentication

Private routes take the user's wallet signature: the client signs a short message (`ClearMyBill login <nonce> <timestamp>`) and sends it as `Authorization: Wallet <pubkey>:<signature>:<nonce>`. The API checks the signature and that the nonce wasn't used before. Pollar sessions sign the same way through the Pollar wallet.

## App routes

### `POST /api/bills/extract`

Multipart body with the bill image or PDF (max 10 MB). Auth required.
Stores the file in the private `bills` bucket and returns Claude's masked reading. Response shape: see [../product/ai-features.md](../product/ai-features.md#1-bill-reader). Also returns `uploadId`.

### `POST /api/facilities/verify`

`{ "facilityName": "Mbagathi County Hospital" }` → `{ "verdict": "registry_match", "facility": "<pubkey>", "evidence": [{ "source": "KMPDC", "url": "...", "match": "..." }] }`

### `POST /api/bills`

Auth required.
```json
{ "uploadId": "...", "facility": "<pubkey>", "invoiceNumber": "INV-2026-018442",
  "invoiceDate": "2026-11-26", "totalKes": 382450, "targetUsdc": 2950.00,
  "story": { "en": "...", "sw": "..." } }
```
No photo? Send `"manual": true` and `"patientName": "Joseph Kamau"` instead of `uploadId`. The API masks the name (`J*** K***`) before saving and never stores the full name; red flags come from the typed fields. Hand-entered bills have no upload (`bills.upload_id` is null).

Returns `{ "billId": "<short id>", "invoiceHash": "<hex>", "targetUsdc": 2964.73, "redFlags": [] }`. The client then sends `create_bill`. The bill shows up publicly once the API sees the `Bill` account on-chain.

### `POST /api/bills/:id/story`

`{ "notes": "Baba was admitted after a road accident..." }` → `{ "en": "...", "sw": "...", "whatsapp": "..." }`

### `GET /api/bills/:id`

Public bill view: off-chain metadata (masked) merged with the on-chain `Bill` account and recent events.

### `POST /api/facilities/apply`

`{ "name", "registryRef", "county", "contactEmail", "payoutWallet" }`. Stored for admin review.

### `GET /api/admin/applications`

Auth required, and the signed-in wallet must be the `ADMIN_WALLET` env var (403 otherwise, and always 403 when it is unset). Returns `{ "applications": [{ "id", "name", "registryRef", "county", "contactEmail", "payoutWallet", "status", "createdAt" }] }`, newest first.

### `POST /api/reports`

`{ "billId", "reason" }`. Reports a suspicious fundraiser.

## Public developer API (read-only, no auth)

| Route | Returns |
|---|---|
| `GET /api/v1/bills?status=confirmed&facility=<pubkey>&requester=<wallet>&limit=20&cursor=` | Bill summaries; `requester` must be a Solana address (400 otherwise) |
| `GET /api/v1/bills/:id` | One bill: public fields plus `onChain` (`{ status, raised, released, refunded, deadline }` in USDC, or `null` when the bill's account isn't on chain yet or the RPC fails) |
| `GET /api/v1/facilities` | Verified facilities and payout wallets |
| `GET /api/v1/stats` | Held, released, refunded, bills on chain, bills settled (from the program's accounts), bills created and hospitals (from the database) |

Rate limit: 60 requests per minute per IP. On-chain figures come from `getProgramAccounts` on `SOLANA_RPC_URL` (default devnet) for `PROGRAM_ID`, cached for 15 seconds per instance. If the RPC fails, `/v1/stats` still answers 200 with the on-chain fields `null` and `chainError: true`.

Example:

```bash
curl https://clearmybill.codewitheugene.top/api/v1/stats
```
```json
{ "billsCreated": 14, "hospitals": 3, "billsOnChain": 12, "billsSettled": 6, "heldUsdc": 1240.5, "releasedUsdc": 8810, "refundedUsdc": 75, "chainError": false }
```
