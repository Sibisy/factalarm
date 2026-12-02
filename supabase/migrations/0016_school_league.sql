-- 학교 대항전 (docs/TITLES.md)
-- 시즌은 한 달. 한국 시간 매달 1일 0시에 끝나고, 매일 도는 작업이 지난 시즌을 확정한다.

-- 학교에 들어온 시각 (시즌이 끝난 뒤 들어온 사람은 우승 칭호를 받지 못한다)
alter table public.profiles add column school_joined_at timestamptz;
update public.profiles set school_joined_at = now() where school_code is not null;

-- 끝난 시즌 결과 (서버만 쓴다, 화면은 API로 읽는다)
create table public.league_seasons (
  season text primary key check (season ~ '^\d{4}-\d{2}$'),
  winner_code text,
  standings jsonb not null,
  settled_at timestamptz not null default now()
);

alter table public.league_seasons enable row level security;
revoke all on public.league_seasons from anon, authenticated;
grant all on public.league_seasons to service_role;

-- 학교 만들기·들어가기에서 들어온 시각을 남긴다 (학교가 바뀔 때만)
create function public.track_school_joined_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.school_code is distinct from old.school_code then
    new.school_joined_at := case when new.school_code is null then null else now() end;
  end if;
  return new;
end;
$$;

create trigger profiles_school_joined_at
  before update of school_code on public.profiles
  for each row execute function public.track_school_joined_at();
