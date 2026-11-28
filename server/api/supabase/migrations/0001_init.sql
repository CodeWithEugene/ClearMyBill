-- ClearMyBill off-chain data. See docs/architecture/data-model.md.
-- Money state lives on Solana; these tables never decide anything about funds.
-- Row-level security is on and there are no policies: only the API's service role can read or write.

create table facilities (
  pubkey        text primary key,
  name          text not null,
  registry_ref  text not null,
  county        text not null,
  payout_wallet text not null,
  created_at    timestamptz not null default now()
);

create table uploads (
  id            uuid primary key,
  wallet        text not null,
  media_type    text not null,
  storage_path  text not null,
  bill          jsonb not null,          -- masked reading: never a full patient name
  red_flags     jsonb not null default '[]',
  created_at    timestamptz not null default now(),
  delete_after  timestamptz             -- set 30 days after the bill settles or refunds
);

create table bills (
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
  upload_id           uuid not null references uploads(id),
  created_at          timestamptz not null default now()
);
create index bills_facility_idx on bills (facility, created_at desc);

create table facility_applications (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  registry_ref  text not null,
  county        text not null,
  contact_email text not null,
  payout_wallet text not null,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at    timestamptz not null default now()
);

create table reports (
  id         uuid primary key default gen_random_uuid(),
  bill_id    text not null,
  reason     text not null,
  created_at timestamptz not null default now()
);

create table auth_nonces (
  nonce      text primary key,
  expires_at timestamptz not null
);

create table rate_hits (
  key text not null,
  at  timestamptz not null default now()
);
create index rate_hits_key_at_idx on rate_hits (key, at);

alter table facilities enable row level security;
alter table uploads enable row level security;
alter table bills enable row level security;
alter table facility_applications enable row level security;
alter table reports enable row level security;
alter table auth_nonces enable row level security;
alter table rate_hits enable row level security;

-- Private bucket for bill images: served only through short-lived signed URLs.
insert into storage.buckets (id, name, public) values ('bills', 'bills', false) on conflict do nothing;

-- Demo hospitals (fictional) for devnet.
insert into facilities (pubkey, name, registry_ref, county, payout_wallet) values
  ('4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw', 'Uhai Community Hospital', 'KMPDC-DEMO-0042', 'Nairobi', '4wBqpZM9xaSheZzJSMawUKKwhdpChKbZ5eu5ky4Vigw')
on conflict do nothing;
