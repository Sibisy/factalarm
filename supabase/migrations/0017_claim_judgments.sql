-- 내 판단 먼저 남기기 (docs/JUDGMENT.md)
-- 결과가 나오기 전에 남긴 내 생각. 한 번 남기면 고칠 수 없고(잠김), 나만 본다.
-- 서버(service_role)만 읽고 쓴다. 탈퇴하면 프로필과 함께 지워진다.
create table public.claim_judgments (
  claim_id uuid not null references public.claims (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  -- true: 사실 같아, false: 가짜 같아, unsure: 모르겠어
  verdict text not null check (verdict in ('true', 'false', 'unsure')),
  -- 수상한 점 (lib/correction.ts의 SIGNAL_CODES)
  signals text[] not null default '{}',
  -- 남길 때의 단계 (확인 중, 관련 보도만 있음일 때만 남길 수 있다)
  stage_at_judge text not null,
  created_at timestamptz not null default now(),
  primary key (claim_id, profile_id)
);

create index on public.claim_judgments (profile_id);

alter table public.claim_judgments enable row level security;
revoke all on public.claim_judgments from anon, authenticated;
grant all on public.claim_judgments to service_role;
