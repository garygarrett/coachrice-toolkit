-- Bug reports and feedback sent from the "?" help button (bottom right of every signed-in page).
-- Stores the message, whether it is a bug or general feedback, and the page it was sent from.
-- Run this once in the Supabase SQL editor BEFORE deploying.

create table if not exists feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('bug', 'feedback')),
  message text not null,
  page_path text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists feedback_reports_created_idx on feedback_reports (created_at desc);

-- Lock the table: browsers cannot read it directly. Only our server functions
-- (which check who is calling) can reach it.
alter table feedback_reports enable row level security;
