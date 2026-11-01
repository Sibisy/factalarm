-- 7단계: 우리 학교 게시판, 근거 추가 횟수 제한, 복구 코드

create table public.evidence_submissions (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null,
  created_at timestamptz not null default now()
);

create index on public.evidence_submissions (user_id, created_at);

-- 복구 코드 원문은 저장하지 않고 해시만 저장한다.
create table public.recovery_codes (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  code_hash text not null unique,
  created_at timestamptz not null default now()
);

revoke all on public.evidence_submissions, public.recovery_codes from anon, authenticated;
grant all on public.evidence_submissions, public.recovery_codes to service_role;
grant select on public.evidence_submissions to authenticated;
grant insert (claim_id, user_id, url) on public.evidence_submissions to authenticated;

alter table public.evidence_submissions enable row level security;
alter table public.recovery_codes enable row level security;

create policy "본인 제출 읽기" on public.evidence_submissions
  for select to authenticated using (user_id = public.current_profile_id());
create policy "본인 이름으로 제출" on public.evidence_submissions
  for insert to authenticated with check (user_id = public.current_profile_id());

-- 다른 학생이 누구인지 보여주지 않고 우리 학교 숫자만 돌려준다.
create function public.school_board()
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
  group by claims.id
  order by count(*) desc, claims.created_at desc
  limit 30;
$$;

create function public.set_recovery_code(p_code_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.recovery_codes (profile_id, code_hash)
  values (public.current_profile_id(), p_code_hash)
  on conflict (profile_id) do update
    set code_hash = excluded.code_hash, created_at = now();
$$;

-- 이 기기의 기록을 코드 주인의 프로필로 합치고, 코드는 한 번 쓰면 없앤다.
create function public.redeem_recovery_code(p_code_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_id uuid := public.current_profile_id();
  target_id uuid;
begin
  select profile_id into target_id
  from public.recovery_codes
  where code_hash = p_code_hash;

  if target_id is null then
    return false;
  end if;

  if target_id <> current_id then
    insert into public.claim_followers (claim_id, user_id, created_at)
    select claim_id, target_id, created_at
    from public.claim_followers
    where user_id = current_id
    on conflict do nothing;

    update public.claims set created_by = target_id where created_by = current_id;
    update public.push_subscriptions set user_id = target_id where user_id = current_id;
    update public.disputes set user_id = target_id where user_id = current_id;
    update public.evidence_submissions set user_id = target_id where user_id = current_id;
    update public.profile_devices set profile_id = target_id where profile_id = current_id;
    delete from public.profiles where id = current_id;
  end if;

  delete from public.recovery_codes where profile_id = target_id;
  return true;
end;
$$;

revoke execute on function public.school_board() from public, anon;
revoke execute on function public.set_recovery_code(text) from public, anon;
revoke execute on function public.redeem_recovery_code(text) from public, anon;
grant execute on function public.school_board() to authenticated;
grant execute on function public.set_recovery_code(text) to authenticated;
grant execute on function public.redeem_recovery_code(text) to authenticated;
