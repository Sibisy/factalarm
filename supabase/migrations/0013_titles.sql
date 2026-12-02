-- 칭호 (docs/TITLES.md)
-- 칭호 조건은 서버(관리자 키)가 계산해서 user_titles에 넣는다. 학생은 직접 칭호를 넣을 수 없다.

-- 프로필에 더하는 것
-- profile_public: 프로필 공개 (기본 숨김, 공개한 사람만 랭킹에 나온다)
-- title_main: 대표 칭호 (서버만 바꾼다)
-- invite_code: 내 초대 링크에 붙는 코드 (누가 초대했는지 세려고)
-- invited_by: 나를 초대한 사람
alter table public.profiles
  add column profile_public boolean not null default false,
  add column title_main text,
  add column invite_code text unique check (invite_code ~ '^[A-Za-z0-9]{8}$'),
  add column invited_by uuid references public.profiles (id) on delete set null;

create index on public.profiles (invited_by) where invited_by is not null;

-- 딴 칭호
create table public.user_titles (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title_id text not null check (title_id ~ '^[a-z0-9-]{2,40}$'),
  earned_at timestamptz not null default now(),
  -- 관리자가 직접 준 칭호(첫발자국 등)면 준 관리자
  granted_by uuid references auth.users (id) on delete set null,
  primary key (profile_id, title_id)
);

create index on public.user_titles (title_id);

alter table public.user_titles enable row level security;
revoke all on public.user_titles from anon, authenticated;
grant all on public.user_titles to service_role;

-- 칭호 조건에 쓰는 활동 기록 (접속한 날, 공유, 로고 연타 등)
-- kind + ref가 같으면 한 번만 남는다. 서버만 읽고 쓴다.
create table public.activity_events (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind ~ '^[a-z0-9_]{2,30}$'),
  ref text not null default '' check (char_length(ref) <= 80),
  created_at timestamptz not null default now(),
  primary key (profile_id, kind, ref)
);

alter table public.activity_events enable row level security;
revoke all on public.activity_events from anon, authenticated;
grant all on public.activity_events to service_role;

-- 이의 제기를 관리자가 받아들였는지 (날카로운눈, 예비관리자 칭호에 쓴다)
alter table public.disputes drop constraint disputes_status_check;
alter table public.disputes
  add constraint disputes_status_check check (status in ('open', 'reviewed', 'accepted', 'closed'));

-- 학교 들어가기: 초대 링크로 들어오면 누가 초대했는지 남긴다 (처음 한 번만, 자기 자신은 안 됨)
drop function public.join_school(text);

create function public.join_school(p_code text, p_inviter text default null)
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

  select schools.name into school_name from public.schools where schools.code = upper(btrim(p_code));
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

revoke execute on function public.join_school(text, text) from public, anon;
grant execute on function public.join_school(text, text) to authenticated;

-- 내 초대 코드 (없으면 만든다)
create function public.my_invite_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public.current_profile_id();
  code text;
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  select invite_code into code from public.profiles where id = me;
  while code is null loop
    code := '';
    for i in 1..8 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      update public.profiles set invite_code = code where id = me;
    exception when unique_violation then
      code := null;
    end;
  end loop;
  return code;
end;
$$;

revoke execute on function public.my_invite_code() from public, anon;
grant execute on function public.my_invite_code() to authenticated;
