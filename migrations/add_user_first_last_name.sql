-- First and last name for signed-in accounts (Dec 2026, Workbench preview).
-- users.full_name stays and is always kept as "First Last", so everything that reads full_name keeps working.
-- Safe to run more than once. Existing names are split at the first space; fix any odd ones in Admin > Users.
alter table public.users add column if not exists first_name text;
alter table public.users add column if not exists last_name text;

update public.users
set first_name = split_part(btrim(full_name), ' ', 1),
    last_name  = nullif(btrim(substr(btrim(full_name), length(split_part(btrim(full_name), ' ', 1)) + 1)), '')
where first_name is null
  and full_name is not null
  and btrim(full_name) <> '';
