-- 관리자 3단계와 칭호 관리 (docs/TITLES.md)

-- 관리자 단계: super(최고 관리자), general(일반 관리자), sub(서브 관리자)
-- 지금 있는 관리자는 최고 관리자로 시작한다.
alter table public.admin_users
  add column role text not null default 'super' check (role in ('super', 'general', 'sub'));

-- 관리자가 빼앗은 칭호. 여기 있으면 조건을 채워도 자동으로 다시 주지 않는다. 다시 주면 지운다.
create table public.title_revocations (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title_id text not null,
  revoked_at timestamptz not null default now(),
  revoked_by uuid references auth.users (id) on delete set null,
  primary key (profile_id, title_id)
);

alter table public.title_revocations enable row level security;
revoke all on public.title_revocations from anon, authenticated;
grant all on public.title_revocations to service_role;
