-- 팩트알림 기본 스키마 (SPEC.md 6장)
-- 사용자 기록은 로그인 계정(auth.users)이 아니라 profiles.id에 연결한다.
-- 복구 코드(7단계)는 새 기기의 profile_devices 연결만 기존 프로필로 바꾸면 된다.

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  nickname text check (char_length(nickname) <= 20),
  school_code text check (char_length(school_code) <= 20),
  role text not null default 'student' check (role in ('student', 'moderator')),
  created_at timestamptz not null default now()
);

create table public.profile_devices (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  normalized_url text not null unique,
  raw_url text not null,
  platform text not null default 'instagram',
  created_at timestamptz not null default now()
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 300),
  category text not null default 'other'
    check (category in ('death_health', 'law_policy', 'product', 'incident', 'other')),
  created_by uuid references public.profiles (id) on delete set null,
  stage text not null default 'CHECKING' check (stage in (
    'CHECKING', 'RELATED_ONLY', 'REFUTED_SINGLE', 'REFUTED_MULTI', 'SUPPORTED_SINGLE',
    'SUPPORTED_MULTI', 'MIXED', 'OFFICIAL_REFUTED', 'OFFICIAL_CONFIRMED'
  )),
  next_check_at timestamptz not null default now(),
  last_checked_at timestamptz,
  week_notice_sent boolean not null default false,
  demo_time_offset_hours integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.claim_followers (
  claim_id uuid not null references public.claims (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (claim_id, user_id)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  title text not null,
  description text,
  press text,
  domain text,
  published_at timestamptz,
  cluster_key text,
  source_tier text not null default 'PRESS' check (source_tier in ('OFFICIAL', 'FACTCHECK', 'PRESS'))
);

create table public.claim_articles (
  claim_id uuid not null references public.claims (id) on delete cascade,
  article_id uuid not null references public.articles (id) on delete cascade,
  relation text not null check (relation in ('refutes', 'supports', 'unrelated', 'mentions_only')),
  confidence real not null check (confidence between 0 and 1),
  summary text,
  is_correction_notice boolean not null default false,
  is_official_statement boolean not null default false,
  judged_at timestamptz not null default now(),
  primary key (claim_id, article_id)
);

create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims (id) on delete cascade,
  type text not null,
  from_stage text,
  to_stage text,
  message text,
  created_at timestamptz not null default now()
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now()
);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 500),
  evidence_url text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);

create index on public.profile_devices (profile_id);
create index on public.claims (post_id);
create index on public.claims (next_check_at);
create index on public.claim_followers (user_id);
create index on public.claim_articles (article_id);
create index on public.timeline_events (claim_id, created_at);
create index on public.push_subscriptions (user_id);
create index on public.disputes (claim_id);
create index on public.profiles (school_code) where school_code is not null;

-- 지금 로그인한 기기가 연결된 프로필을 찾는다.
create function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select profile_id from public.profile_devices where auth_user_id = auth.uid();
$$;

-- 다른 사용자가 누구인지 보여주지 않고 "N명이 궁금해함"만 알려준다.
create function public.claim_follower_count(target_claim_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.claim_followers where claim_id = target_claim_id;
$$;

-- 익명 계정이 만들어지면 프로필과 기기 연결을 자동으로 만든다.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_profile_id uuid;
begin
  insert into public.profiles default values returning id into new_profile_id;
  insert into public.profile_devices (auth_user_id, profile_id) values (new.id, new_profile_id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.current_profile_id() from public, anon;
revoke execute on function public.claim_follower_count(uuid) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.current_profile_id() to authenticated;
grant execute on function public.claim_follower_count(uuid) to authenticated;

-- 권한: 기본 권한을 모두 없애고 필요한 것만 다시 준다.
-- 단계·판정·타임라인은 서버(service_role)만 바꿀 수 있다.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.profiles to authenticated;
grant update (nickname, school_code) on public.profiles to authenticated;

grant select on public.profile_devices to authenticated;

grant select on public.posts to authenticated;
grant insert (normalized_url, raw_url, platform) on public.posts to authenticated;

grant select on public.claims to authenticated;
grant insert (post_id, text, category, created_by) on public.claims to authenticated;

grant select, delete on public.claim_followers to authenticated;
grant insert (claim_id, user_id) on public.claim_followers to authenticated;

grant select on public.articles to authenticated;
grant select on public.claim_articles to authenticated;
grant select on public.timeline_events to authenticated;

grant select, delete on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, keys) on public.push_subscriptions to authenticated;

grant select on public.disputes to authenticated;
grant insert (claim_id, user_id, reason, evidence_url) on public.disputes to authenticated;

alter table public.profiles enable row level security;
alter table public.profile_devices enable row level security;
alter table public.posts enable row level security;
alter table public.claims enable row level security;
alter table public.claim_followers enable row level security;
alter table public.articles enable row level security;
alter table public.claim_articles enable row level security;
alter table public.timeline_events enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.disputes enable row level security;

create policy "본인 프로필 읽기" on public.profiles
  for select to authenticated using (id = public.current_profile_id());
create policy "본인 프로필 수정" on public.profiles
  for update to authenticated
  using (id = public.current_profile_id())
  with check (id = public.current_profile_id());

create policy "본인 기기 연결 읽기" on public.profile_devices
  for select to authenticated using (auth_user_id = auth.uid());

create policy "게시물 읽기" on public.posts
  for select to authenticated using (true);
create policy "게시물 등록" on public.posts
  for insert to authenticated with check (true);

create policy "주장 읽기" on public.claims
  for select to authenticated using (true);
create policy "본인 이름으로 주장 등록" on public.claims
  for insert to authenticated with check (created_by = public.current_profile_id());

create policy "본인 팔로우 읽기" on public.claim_followers
  for select to authenticated using (user_id = public.current_profile_id());
create policy "본인 팔로우 추가" on public.claim_followers
  for insert to authenticated with check (user_id = public.current_profile_id());
create policy "본인 팔로우 취소" on public.claim_followers
  for delete to authenticated using (user_id = public.current_profile_id());

create policy "기사 읽기" on public.articles
  for select to authenticated using (true);
create policy "판정 읽기" on public.claim_articles
  for select to authenticated using (true);
create policy "타임라인 읽기" on public.timeline_events
  for select to authenticated using (true);

create policy "본인 구독 읽기" on public.push_subscriptions
  for select to authenticated using (user_id = public.current_profile_id());
create policy "본인 구독 추가" on public.push_subscriptions
  for insert to authenticated with check (user_id = public.current_profile_id());
create policy "본인 구독 삭제" on public.push_subscriptions
  for delete to authenticated using (user_id = public.current_profile_id());

create policy "본인 이의 제기 읽기" on public.disputes
  for select to authenticated using (user_id = public.current_profile_id());
create policy "본인 이름으로 이의 제기" on public.disputes
  for insert to authenticated with check (user_id = public.current_profile_id());
