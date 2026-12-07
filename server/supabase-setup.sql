-- =====================================================================
-- The Musical Mountain Climb — climber codes + online progress
-- Run this ONCE in a NEW Supabase project (not the n5-maths one):
--   supabase.com → your music project → SQL Editor → New query → paste → Run
-- Then change the teacher key at the very bottom and run that line again.
--
-- What is stored: a climber code (e.g. MMC-07, not a name), a scrambled
-- (bcrypt-hashed) PIN, and the climbing progress. Nothing else.
-- The app only ever talks to the database through the functions below;
-- the tables themselves are locked (row level security on, no policies),
-- so the public app key cannot read or change them directly.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mmc_pupils (
  code          text primary key check (code ~ '^[A-Z0-9-]{3,20}$'),
  pin_hash      text not null,
  progress      jsonb not null default '{}'::jsonb,
  failed        int not null default 0,
  locked_until  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz
);

create table if not exists public.mmc_teacher (
  id        int primary key default 1 check (id = 1),
  key_hash  text not null
);

alter table public.mmc_pupils  enable row level security;
alter table public.mmc_teacher enable row level security;
revoke all on public.mmc_pupils, public.mmc_teacher from anon, authenticated;

-- ---------- helpers (not callable from the app) ----------
create or replace function public.mmc_teacher_ok(p_key text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from mmc_teacher where key_hash = crypt(coalesce(p_key, ''), key_hash));
$$;

create or replace function public.mmc_require_teacher(p_key text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not mmc_teacher_ok(p_key) then
    perform pg_sleep(1);
    raise exception 'Teacher key not recognised';
  end if;
end $$;

create or replace function public.mmc_clean_code(p text) returns text
language sql immutable as $$ select upper(regexp_replace(coalesce(p, ''), '\s', '', 'g')) $$;

-- ---------- pupil functions ----------
-- Sign in: returns {ok:true, progress, updated_at} or {ok:false, error}.
-- 5 wrong PINs lock the code for 10 minutes.
create or replace function public.mmc_login(p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r mmc_pupils%rowtype;
begin
  select * into r from mmc_pupils where code = mmc_clean_code(p_code);
  if not found then
    perform pg_sleep(0.8);
    return jsonb_build_object('ok', false, 'error', 'That code and PIN don''t match. Check them and try again.');
  end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'Too many wrong PINs. Wait 10 minutes, or ask your teacher for a new PIN.');
  end if;
  if r.pin_hash <> crypt(coalesce(p_pin, ''), r.pin_hash) then
    update mmc_pupils
       set failed = failed + 1,
           locked_until = case when failed + 1 >= 5 then now() + interval '10 minutes' else null end
     where code = r.code;
    perform pg_sleep(0.8);
    return jsonb_build_object('ok', false, 'error', 'That code and PIN don''t match. Check them and try again.');
  end if;
  update mmc_pupils set failed = 0, locked_until = null where code = r.code;
  return jsonb_build_object('ok', true, 'code', r.code, 'progress', r.progress, 'updated_at', r.updated_at);
end $$;

-- Save progress (whole progress object, max ~100 KB).
create or replace function public.mmc_save(p_code text, p_pin text, p_progress jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare r mmc_pupils%rowtype;
begin
  select * into r from mmc_pupils where code = mmc_clean_code(p_code);
  if not found or (r.locked_until is not null and r.locked_until > now())
     or r.pin_hash <> crypt(coalesce(p_pin, ''), r.pin_hash) then
    return jsonb_build_object('ok', false, 'error', 'Not signed in');
  end if;
  if jsonb_typeof(p_progress) <> 'object' or octet_length(p_progress::text) > 100000 then
    return jsonb_build_object('ok', false, 'error', 'Progress not valid');
  end if;
  update mmc_pupils set progress = p_progress, updated_at = now() where code = r.code;
  return jsonb_build_object('ok', true, 'updated_at', now());
end $$;

-- ---------- teacher functions (need the teacher key) ----------
create or replace function public.mmc_teacher_list(p_key text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform mmc_require_teacher(p_key);
  return coalesce((select jsonb_agg(jsonb_build_object(
            'code', code, 'progress', progress, 'created_at', created_at,
            'updated_at', updated_at, 'locked', locked_until is not null and locked_until > now())
          order by code) from mmc_pupils), '[]'::jsonb);
end $$;

create or replace function public.mmc_teacher_add(p_key text, p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c text := mmc_clean_code(p_code);
begin
  perform mmc_require_teacher(p_key);
  if c !~ '^[A-Z0-9-]{3,20}$' then raise exception 'Codes use letters, numbers and dashes (3–20 characters)'; end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4,8}$' then raise exception 'PINs are 4–8 digits'; end if;
  if exists (select 1 from mmc_pupils where code = c) then raise exception 'The code % already exists', c; end if;
  insert into mmc_pupils (code, pin_hash) values (c, crypt(p_pin, gen_salt('bf')));
  return jsonb_build_object('ok', true, 'code', c);
end $$;

create or replace function public.mmc_teacher_set_pin(p_key text, p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform mmc_require_teacher(p_key);
  if coalesce(p_pin, '') !~ '^[0-9]{4,8}$' then raise exception 'PINs are 4–8 digits'; end if;
  update mmc_pupils set pin_hash = crypt(p_pin, gen_salt('bf')), failed = 0, locked_until = null
   where code = mmc_clean_code(p_code);
  if not found then raise exception 'No such code'; end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.mmc_teacher_delete(p_key text, p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform mmc_require_teacher(p_key);
  delete from mmc_pupils where code = mmc_clean_code(p_code);
  return jsonb_build_object('ok', found);
end $$;

-- ---------- who may call what ----------
revoke all on function public.mmc_teacher_ok(text), public.mmc_require_teacher(text),
  public.mmc_login(text, text), public.mmc_save(text, text, jsonb),
  public.mmc_teacher_list(text), public.mmc_teacher_add(text, text, text),
  public.mmc_teacher_set_pin(text, text, text), public.mmc_teacher_delete(text, text)
  from public, anon, authenticated;
grant execute on function public.mmc_login(text, text), public.mmc_save(text, text, jsonb),
  public.mmc_teacher_list(text), public.mmc_teacher_add(text, text, text),
  public.mmc_teacher_set_pin(text, text, text), public.mmc_teacher_delete(text, text)
  to anon;

-- ---------- teacher key ----------
-- Change CHANGE-ME-to-a-long-passphrase below to your own long passphrase, then run this line.
-- You type the same passphrase in the app's teacher view (Class tab). It is stored scrambled.
insert into public.mmc_teacher (id, key_hash)
values (1, extensions.crypt('CHANGE-ME-to-a-long-passphrase', extensions.gen_salt('bf')))
on conflict (id) do update set key_hash = excluded.key_hash;
