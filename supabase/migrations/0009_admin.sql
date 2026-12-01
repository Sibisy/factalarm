-- 관리자 화면 (/admin)
-- 관리자는 앱에서 가입한 계정 중 이 표에 들어간 계정이다. 서버(관리자 키)만 읽고 쓴다.
create table public.admin_users (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant all on public.admin_users to service_role;

-- 소문 숨기기: 욕설·개인정보가 들어간 등록글을 다른 학생에게 보이지 않게 한다.
-- 등록한 학생과 이미 팔로우한 학생에게는 계속 보인다.
alter table public.claims
  add column hidden boolean not null default false,
  add column hidden_at timestamptz;

create index on public.claims (created_at);

drop policy "주장 읽기" on public.claims;
create policy "주장 읽기" on public.claims
  for select to authenticated using (
    not hidden
    or created_by = public.current_profile_id()
    or exists (
      select 1 from public.claim_followers follows
      where follows.claim_id = claims.id and follows.user_id = public.current_profile_id()
    )
  );

-- 우리 학교 게시판에서 숨긴 소문을 뺀다. (나머지는 0005와 같다)
create or replace function public.school_board()
returns table (
  claim_id uuid,
  claim_text text,
  stage text,
  followers integer,
  stage_changed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    claims.id,
    claims.text,
    claims.stage,
    count(*)::integer,
    (
      select max(events.created_at)
      from public.timeline_events events
      where events.claim_id = claims.id and events.type = 'stage_changed'
    )
  from public.claim_followers follows
  join public.profiles students on students.id = follows.user_id
  join public.claims claims on claims.id = follows.claim_id
  where students.school_code = (
    select me.school_code from public.profiles me where me.id = public.current_profile_id()
  )
    and not claims.hidden
  group by claims.id
  order by count(*) desc, claims.created_at desc
  limit 30;
$$;
