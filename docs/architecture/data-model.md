# Data model (Neon Postgres)

Neon Postgres (through the Vercel Marketplace) stores what can't or shouldn't go on-chain. **Money state is never stored here as truth.** Where a table mirrors chain data, the chain wins.

Only the API connects, with `DATABASE_URL`. The browser never talks to the database. Schema: `server/api/db/schema.sql`.

## Tables

### `bills`

| Column | Type | Notes |
|---|---|---|
| `id` | `text` primary key | Short public ID used in `/b/[id]` |
| `bill_pubkey` | `text` unique | On-chain `Bill` address, set once seen on-chain |
| `invoice_hash` | `text` unique | Matches the on-chain seed |
| `requester_wallet` | `text` | |
| `facility_pubkey` | `text` | |
| `invoice_number` | `text` | |
| `invoice_date` | `date` | |
| `total_kes` | `integer` | As printed on the bill |
| `target_usdc` | `numeric(12,2)` | |
| `kes_per_usdc` | `numeric(10,4)` | Rate used at creation |
| `patient_name_masked` | `text` | e.g. `J*** K***` |
| `story_en`, `story_sw` | `text` | |
| `red_flags` | `jsonb` | From the bill reader |
| `upload_id` | `uuid` | Links to the bill image |
| `created_at` | `timestamptz` | |

### `uploads`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` primary key | |
| `wallet` | `text` | Who uploaded it |
| `storage_path` | `text` | Path in the private `bills` bucket |
| `ai_output` | `jsonb` | Masked bill reader output |
| `delete_after` | `timestamptz` | 30 days after the bill settles or is refunded |

### `facility_checks`

Cached hospital verification. `facility_name_normalised` (primary key), `verdict`, `evidence` (`jsonb`), `checked_at`. Entries older than 7 days are refreshed.

### `facility_applications`

`id`, `name`, `registry_ref`, `county`, `contact_email`, `payout_wallet`, `status` (`pending`, `approved`, `rejected`), `check_id`, `created_at`.

### `reports`

`id`, `bill_id`, `reason`, `reporter_ip_hash`, `created_at`.

### `auth_nonces`

`nonce` (primary key), `wallet`, `used_at`. Prevents replayed login signatures.

## Storage

- Bucket `bills`, **private**. Served only to the uploader (signed URLs, 5 minutes) and to the matching facility in the hospital console.
- Files are deleted at `uploads.delete_after` by a scheduled job.
