-- ============================================================
-- Sellora Full Schema Migration
-- ============================================================

-- PUSH TOKENS
create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  token text not null,
  platform text default 'expo',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, token)
);
alter table push_tokens enable row level security;
create policy "Users manage own tokens" on push_tokens for all using (auth.uid() = user_id);

-- WARNINGS
create table if not exists warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  chat_id uuid references chats(id) on delete cascade,
  message_id uuid references chat_messages(id) on delete cascade,
  reason text not null,
  type text not null default 'spam',
  acknowledged boolean default false,
  created_at timestamptz default now()
);
alter table warnings enable row level security;
create policy "Users see own warnings" on warnings for select using (auth.uid() = user_id);
create policy "Service insert warnings" on warnings for insert with check (true);

-- BLOCKED USERS
create table if not exists blocked_users (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references profiles(id) on delete cascade,
  blocked_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique (blocker_id, blocked_id)
);
alter table blocked_users enable row level security;
create policy "Users manage own blocks" on blocked_users for all using (auth.uid() = blocker_id);

-- ORDERS
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references profiles(id) on delete cascade,
  seller_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  amount numeric(12,2) not null,
  currency text not null default 'USD',
  commission numeric(12,2) not null default 0,
  seller_amount numeric(12,2) not null default 0,
  status text not null default 'pending',
  payment_method text not null default 'paypal',
  payment_id text,
  paypal_order_id text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table orders enable row level security;
create policy "Buyer/seller see own orders" on orders for select using (auth.uid() = buyer_id or auth.uid() = seller_id);
create policy "Service insert orders" on orders for insert with check (true);
create policy "Service update orders" on orders for update using (true);

-- BOOST PAYMENTS
create table if not exists boost_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  tier text not null,
  amount numeric(10,2) not null,
  paystack_ref text unique,
  paystack_access_code text,
  status text not null default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table boost_payments enable row level security;
create policy "Users see own boost payments" on boost_payments for select using (auth.uid() = user_id);
create policy "Service manage boost payments" on boost_payments for all using (true);

-- KYC DOCUMENTS
create table if not exists kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  document_type text not null default 'national_id',
  document_front_url text,
  document_back_url text,
  selfie_url text,
  ocr_data jsonb,
  status text not null default 'pending',
  rejection_reason text,
  reviewer_notes text,
  submitted_at timestamptz default now(),
  reviewed_at timestamptz,
  created_at timestamptz default now()
);
alter table kyc_documents enable row level security;
create policy "Users manage own kyc" on kyc_documents for all using (auth.uid() = user_id);
create policy "Service update kyc" on kyc_documents for update using (true);

-- PRODUCT MODERATION LOGS
create table if not exists moderation_logs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  action text not null,
  reason text,
  ai_score numeric,
  ai_flags text[],
  moderator_id uuid references profiles(id),
  created_at timestamptz default now()
);
alter table moderation_logs enable row level security;
create policy "Sellers see own moderation logs" on moderation_logs for select using (
  exists (select 1 from products p where p.id = product_id and p.seller_id = auth.uid())
);
create policy "Service insert moderation" on moderation_logs for insert with check (true);

-- SELLER REPORTS
create table if not exists seller_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  seller_id uuid not null references profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'pending',
  created_at timestamptz default now(),
  unique (reporter_id, seller_id)
);
alter table seller_reports enable row level security;
create policy "Users submit seller reports" on seller_reports for insert with check (auth.uid() = reporter_id);
create policy "Service read seller reports" on seller_reports for select using (true);

-- APPEAL KYC LINK (add kyc_document_id to suspension_appeals)
alter table suspension_appeals add column if not exists kyc_document_id uuid references kyc_documents(id);
alter table suspension_appeals add column if not exists kyc_status text default 'none';

-- NOTIFICATION MODAL LOG (track which notifications user has dismissed)
create table if not exists notification_dismissals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  notification_id uuid references notifications(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, notification_id)
);
alter table notification_dismissals enable row level security;
create policy "Users manage own dismissals" on notification_dismissals for all using (auth.uid() = user_id);

-- INDEX IMPROVEMENTS
create index if not exists idx_push_tokens_user_id on push_tokens(user_id);
create index if not exists idx_warnings_user_id on warnings(user_id);
create index if not exists idx_orders_buyer_id on orders(buyer_id);
create index if not exists idx_orders_seller_id on orders(seller_id);
create index if not exists idx_orders_product_id on orders(product_id);
create index if not exists idx_boost_payments_user_id on boost_payments(user_id);
create index if not exists idx_seller_reports_seller_id on seller_reports(seller_id);
