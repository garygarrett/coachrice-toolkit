-- Reports of inaccurate AI evidence from the Session Observation Form Mentor Coaching tool.
-- A mentor coach flags an evidence item the AI found, so the team can improve the model.
-- Stores only the behavior, the reason, the optional note, and the evidence text that was shown.
-- The transcript itself is never stored here. Run this once in the Supabase SQL editor
-- BEFORE deploying.

create table if not exists evidence_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  draft_id uuid references observation_drafts(id) on delete set null,
  behavior_id text not null,
  reason text not null check (reason in ('not_evidence', 'wrong_behavior', 'wrong_speaker', 'quote_inaccurate', 'other')),
  note text,
  ai_quote text,
  evidence_text text,
  created_at timestamptz not null default now()
);

create index if not exists evidence_reports_created_idx on evidence_reports (created_at desc);

-- Lock the table: browsers cannot read it directly. Only our server functions
-- (which check who is calling) can reach it.
alter table evidence_reports enable row level security;
