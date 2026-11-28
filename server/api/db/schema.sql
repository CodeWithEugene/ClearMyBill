-- ClearMyBill off-chain data on Neon Postgres. See docs/architecture/data-model.md.
-- Money state lives on Solana; these tables never decide anything about funds.
-- Only the API connects (DATABASE_URL); the browser never talks to the database.
-- Run once: psql "$DATABASE_URL" -f db/schema.sql   (safe to re-run)

create table if not exists facilities (
  pubkey        text primary key,
  name          text not null,
  registry_ref  text not null,
  county        text not null,
  payout_wallet text not null,
  created_at    timestamptz not null default now()
);

create table if not exists uploads (
  id            uuid primary key,
  wallet        text not null,
  media_type    text not null,
  bytes         bytea not null,          -- the bill image: private, never served publicly
  bill          jsonb not null,          -- masked reading: never a full patient name
  red_flags     jsonb not null default '[]',
  created_at    timestamptz not null default now(),
  delete_after  timestamptz             -- set 30 days after the bill settles or refunds
);

create table if not exists bills (
  id                  text primary key,
  invoice_hash        text not null unique,
  requester           text not null,
  facility            text not null references facilities(pubkey),
  invoice_number      text not null,
  invoice_date        date not null,
  total_kes           numeric(14,2) not null,
  target_usdc         numeric(14,2) not null,
  kes_per_usdc        numeric(10,4) not null,
  patient_name_masked text not null,
  story               jsonb not null,
  red_flags           jsonb not null default '[]',
  upload_id           uuid references uploads(id),  -- null when the bill was entered by hand
  created_at          timestamptz not null default now()
);
alter table bills alter column upload_id drop not null;  -- older databases; a no-op when already nullable
create index if not exists bills_facility_idx on bills (facility, created_at desc);

create table if not exists facility_checks (
  name       text primary key,            -- normalised facility name
  evidence   jsonb not null,
  checked_at timestamptz not null
);

create table if not exists facility_applications (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  registry_ref  text not null,
  county        text not null,
  contact_email text not null,
  payout_wallet text not null,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at    timestamptz not null default now()
);

create table if not exists reports (
  id         uuid primary key default gen_random_uuid(),
  bill_id    text not null,
  reason     text not null,
  created_at timestamptz not null default now()
);

create table if not exists auth_nonces (
  nonce      text primary key,
  expires_at timestamptz not null
);

create table if not exists rate_hits (
  key text not null,
  at  timestamptz not null default now()
);
create index if not exists rate_hits_key_at_idx on rate_hits (key, at);

-- Demo hospital (fictional) for devnet.
-- Demo hospitals (fictional), registered on devnet by server/scripts/seed-devnet.ts.
-- pubkey = the on-chain Facility account; payout_wallet = its USDC token account.
insert into facilities (pubkey, name, registry_ref, county, payout_wallet) values
  ('7aCMZgZKn36Q81zqT5xKNS3RL4NpjraG4qsBU62dDZmk', 'Uhai Community Hospital', 'KMPDC-DEMO-0042', 'Nairobi', 'Fzqpy4FoUTVyaRqEqwJqNrdkoUVJAWRHxiBFH4gDuwQx'),
  ('5A4n8QafMG9F7SD2LRoWh6fqNovACrnTuRg5ffaneyWE', 'Baraka Mission Hospital', 'DEMO-KE-0002', 'Kisumu', '2DkV1fTDY7hnFDtVNJC2M9JVuPDgjrWSQHMurWsq2XA7')
on conflict do nothing;
