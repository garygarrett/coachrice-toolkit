-- Observation Triads: each cohort participant goes through two Observation Triads (the CoachRICE Level 1
-- "Associate Certified Coach (ACC) Observation Form") before mentor coaching starts. An admin uploads the
-- filled PDFs; the app reads Observed / Not Observed for each qualifier and behavior plus the assessor's
-- written feedback. Mentor coaches see them next to the participant's SOFs. They are NEVER used by the
-- Competency Review Form.
-- Run this once in the Supabase SQL editor, BEFORE deploying this version of the app.
-- Like the other mentor-coach tables, it is read and written only through the server (service role); RLS blocks browsers.

create table if not exists observation_triads (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references observation_participants(id) on delete cascade,
  triad_number smallint not null check (triad_number in (1, 2)),
  coach_name text not null default '',      -- the "Coach:" name as printed on the PDF
  assessor text not null default '',
  session_date text not null default '',    -- as written on the form, e.g. 10/28/26
  ratings jsonb not null default '{}'::jsonb, -- { "q1": "observed", "q2": "not_observed", "q3": ..., "A3.1": "observed", ... }
  strengths text not null default '',
  suggestions text not null default '',
  ethical_concerns text not null default '',
  source_filename text not null default '',
  uploaded_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One Triad #1 and one Triad #2 per participant. Uploading again replaces it.
create unique index if not exists observation_triads_one_per_slot
  on observation_triads (participant_id, triad_number);

alter table observation_triads enable row level security;
