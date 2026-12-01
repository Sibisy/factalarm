-- 관리자 도구: 통계 기준일, 테스트 소문 표시, 홈 공지, 관리자 활동 기록

-- 앱 설정 (stats_since: 통계를 세기 시작한 날, notice: 홈 화면 공지)
create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant all on public.app_settings to service_role;
grant select on public.app_settings to authenticated;

-- 공지만 모두가 읽을 수 있다. 다른 설정은 서버만 본다.
create policy "공지 읽기" on public.app_settings
  for select to authenticated using (key = 'notice');

insert into public.app_settings (key, value) values ('stats_since', to_jsonb(now()));

-- 개발·시험하면서 등록한 소문을 통계에서 뺀다. 지금까지 등록된 소문은 모두 시험용이다.
alter table public.claims
  add column is_test boolean not null default false;

update public.claims set is_test = true;

-- 관리자가 한 일을 남긴다 (숨기기, 테스트 표시, 공지, 기준일 등). 서버만 읽고 쓴다.
create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index on public.admin_actions (created_at);

alter table public.admin_actions enable row level security;
revoke all on public.admin_actions from anon, authenticated;
grant all on public.admin_actions to service_role;
