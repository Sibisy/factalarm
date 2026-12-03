-- 관리자 통제 강화 (2026-12-03): 사용자 차단, 하루 제한, 긴급 스위치
-- 막는 것은 화면이 아니라 DB 규칙에서 한다 (브라우저가 DB에 바로 쓰는 길이 있어서).

-- 차단: 관리자만 바꾼다 (학생은 이 칸을 고칠 권한이 없다)
alter table public.profiles
  add column blocked_at timestamptz,
  add column blocked_reason text check (char_length(blocked_reason) <= 100);

-- 긴급 스위치와 하루 제한 기본값 (관리자 화면에서 바꾼다)
insert into public.app_settings (key, value) values
  ('pauses', '{"claims": false, "schools": false, "disputes": false, "evidence": false, "signup": false}'),
  ('daily_limits', '{"claims": 10, "disputes": 10, "evidence": 5}'),
  ('demo_panel', '"admins"')
on conflict (key) do nothing;

-- 지금 이 사용자가 p_kind(claims, disputes, evidence, schools)를 할 수 없는 이유. 할 수 있으면 null.
-- blocked: 차단됨 / paused: 관리자가 멈춤 / too_many: 최근 24시간 제한을 넘음
create function public.write_block_reason(p_kind text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  used integer := 0;
  lim integer;
begin
  if me is null then
    return 'not_signed_in';
  end if;
  if exists (select 1 from public.profiles where id = me and blocked_at is not null) then
    return 'blocked';
  end if;
  if coalesce((select (value ->> p_kind)::boolean from public.app_settings where key = 'pauses'), false) then
    return 'paused';
  end if;

  lim := (select (value ->> p_kind)::integer from public.app_settings where key = 'daily_limits');
  if lim is not null then
    if p_kind = 'claims' then
      select count(*) into used from public.claims where created_by = me and created_at > now() - interval '1 day';
    elsif p_kind = 'disputes' then
      select count(*) into used from public.disputes where user_id = me and created_at > now() - interval '1 day';
    elsif p_kind = 'evidence' then
      select count(*) into used from public.evidence_submissions where user_id = me and created_at > now() - interval '1 day';
    end if;
    if used >= lim then
      return 'too_many';
    end if;
  end if;
  return null;
end;
$$;

revoke execute on function public.write_block_reason(text) from public, anon;
grant execute on function public.write_block_reason(text) to authenticated;

-- 소문·이의 제기·근거 기사 올리기에 차단·멈춤·제한을 건다
drop policy "본인 이름으로 주장 등록" on public.claims;
create policy "본인 이름으로 주장 등록" on public.claims
  for insert to authenticated
  with check (created_by = public.current_profile_id() and public.write_block_reason('claims') is null);

drop policy "본인 이름으로 이의 제기" on public.disputes;
create policy "본인 이름으로 이의 제기" on public.disputes
  for insert to authenticated
  with check (user_id = public.current_profile_id() and public.write_block_reason('disputes') is null);

drop policy "본인 이름으로 제출" on public.evidence_submissions;
create policy "본인 이름으로 제출" on public.evidence_submissions
  for insert to authenticated
  with check (user_id = public.current_profile_id() and public.write_block_reason('evidence') is null);

-- 차단된 사람은 닉네임을 못 바꾼다 (관리자가 지운 닉네임을 다시 못 쓰게). 서버(관리자)는 바꿀 수 있다.
create function public.guard_blocked_nickname()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.nickname is distinct from old.nickname
     and old.blocked_at is not null
     and coalesce(auth.role(), '') = 'authenticated' then
    raise exception 'blocked';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_blocked_nickname
  before update of nickname on public.profiles
  for each row execute function public.guard_blocked_nickname();

-- 학교 만들기에도 차단·멈춤을 건다 (0018의 함수 앞에 검사만 더함)
create or replace function public.create_school(p_name text, p_code text)
returns table (code text, name text, existed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  clean_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  new_code text := upper(btrim(coalesce(p_code, '')));
  found public.schools%rowtype;
  reason text := public.write_block_reason('schools');
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if reason is not null then
    raise exception '%', reason;
  end if;
  if char_length(clean_name) < 2 or char_length(clean_name) > 30 then
    raise exception 'invalid_name';
  end if;

  select * into found from public.schools where name_key = public.school_name_key(clean_name);
  if found.code is not null then
    if found.hidden then
      raise exception 'hidden_school';
    end if;
    return query select found.code, found.name, true;
    return;
  end if;

  if new_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'invalid_code';
  end if;
  if exists (select 1 from public.schools where schools.code = new_code) then
    raise exception 'code_taken';
  end if;
  if (
    select count(*) from public.schools
    where created_by = me and created_at > now() - interval '1 day'
  ) >= 3 then
    raise exception 'too_many';
  end if;

  insert into public.schools (code, name, name_key, created_by)
  values (new_code, clean_name, public.school_name_key(clean_name), me);
  update public.profiles set school_code = new_code where id = me;

  return query select new_code, clean_name, false;
end;
$$;
