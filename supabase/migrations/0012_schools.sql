-- 학교 코드 만들기와 초대
-- 학생이 학교 이름을 넣으면 코드가 만들어지고, 친구는 초대 링크나 코드로 들어온다.
-- 학교 코드는 만들어진 것만 쓸 수 있다. 예전에 직접 적어 둔 코드는 그대로 둔다.

create table public.schools (
  code text primary key check (code ~ '^[A-Z2-9]{5}$'),
  name text not null check (char_length(name) between 2 and 30),
  name_key text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.schools enable row level security;
revoke all on public.schools from anon, authenticated;
grant all on public.schools to service_role;
-- 학교 이름과 코드는 초대에 쓰는 정보라 로그인한 사용자 누구나 읽을 수 있다. 만든 사람은 보여주지 않는다.
grant select (code, name, created_at) on public.schools to authenticated;
create policy "학교 읽기" on public.schools for select to authenticated using (true);

-- 학교 코드는 아래 함수로만 바꾼다 (없는 코드를 막기 위해).
revoke update (school_code) on public.profiles from authenticated;

-- 같은 학교인지 비교할 때 띄어쓰기와 대소문자는 무시한다.
create function public.school_name_key(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(coalesce(p_name, ''), '\s+', '', 'g'));
$$;

-- 학교 만들기: 같은 이름이 있으면 그 학교를 돌려주고(existed = true), 없으면 새로 만든다.
-- 새로 만들면 만든 사람도 그 학교로 들어간다. 도배를 막으려고 하루에 3개까지만 만들 수 있다.
create function public.create_school(p_name text)
returns table (code text, name text, existed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  clean_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  found public.schools%rowtype;
  new_code text;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if char_length(clean_name) < 2 or char_length(clean_name) > 30 then
    raise exception 'invalid_name';
  end if;

  select * into found from public.schools where name_key = public.school_name_key(clean_name);
  if found.code is not null then
    return query select found.code, found.name, true;
    return;
  end if;

  if (
    select count(*) from public.schools
    where created_by = me and created_at > now() - interval '1 day'
  ) >= 3 then
    raise exception 'too_many';
  end if;

  loop
    new_code := '';
    for i in 1..5 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.schools where schools.code = new_code);
  end loop;

  insert into public.schools (code, name, name_key, created_by)
  values (new_code, clean_name, public.school_name_key(clean_name), me);
  update public.profiles set school_code = new_code where id = me;

  return query select new_code, clean_name, false;
end;
$$;

-- 학교 들어가기 / 나가기 (p_code가 null이면 나가기)
create function public.join_school(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  school_name text;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if p_code is null then
    update public.profiles set school_code = null where id = me;
    return null;
  end if;

  select schools.name into school_name from public.schools where schools.code = upper(btrim(p_code));
  if school_name is null then
    raise exception 'no_such_school';
  end if;

  update public.profiles set school_code = upper(btrim(p_code)) where id = me;
  return school_name;
end;
$$;

revoke execute on function public.create_school(text) from public, anon;
revoke execute on function public.join_school(text) from public, anon;
grant execute on function public.create_school(text) to authenticated;
grant execute on function public.join_school(text) to authenticated;
