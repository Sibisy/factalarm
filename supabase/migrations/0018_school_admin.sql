-- 관리자 학교 관리 (2026-12-03)
-- 테스트 학교: 대항전과 통계에서 뺀다. 학생 화면은 그대로.
-- 숨긴 학교: 새로 못 들어오고(코드 찾기·초대 링크·같은 이름 만들기 막음), 대항전과 통계에서 뺀다.
--   이미 들어와 있던 학생은 그대로다. 다시 보이게 하면 원래대로 돌아온다.
-- 지우기: 학교를 없애고 들어와 있던 학생은 학교 없음이 된다 (서버 관리자 API만 부른다).

alter table public.schools
  add column is_test boolean not null default false,
  add column hidden boolean not null default false;

-- 코드 찾기에서 숨긴 학교를 거르려고 hidden도 읽게 한다
grant select (hidden) on public.schools to authenticated;

-- 학교 만들기: 같은 이름의 숨긴 학교가 있으면 만들지 않는다 (hidden_school)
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
begin
  if me is null then
    raise exception 'not_signed_in';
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

-- 학교 들어가기 / 나가기: 숨긴 학교는 없는 학교처럼 본다
create or replace function public.join_school(p_code text, p_inviter text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  school_name text;
  inviter uuid;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if p_code is null then
    update public.profiles set school_code = null where id = me;
    return null;
  end if;

  select schools.name into school_name from public.schools
  where schools.code = upper(btrim(p_code)) and not schools.hidden;
  if school_name is null then
    raise exception 'no_such_school';
  end if;

  if p_inviter is not null then
    select id into inviter from public.profiles where invite_code = btrim(p_inviter);
  end if;

  update public.profiles
  set school_code = upper(btrim(p_code)),
      invited_by = case
        when invited_by is null and inviter is not null and inviter <> me then inviter
        else invited_by
      end
  where id = me;
  return school_name;
end;
$$;

-- 학교 지우기: 학생들의 학교 코드를 비우고 학교를 지운다. 비운 학생 수를 돌려준다.
create function public.admin_delete_school(p_code text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  moved integer;
begin
  update public.profiles set school_code = null where school_code = p_code;
  get diagnostics moved = row_count;
  delete from public.schools where code = p_code;
  if not found then
    raise exception 'no_such_school';
  end if;
  return moved;
end;
$$;

revoke execute on function public.admin_delete_school(text) from public, anon, authenticated;
grant execute on function public.admin_delete_school(text) to service_role;
