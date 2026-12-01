-- 앱 안 회원가입·로그인 (아이디 + 비밀번호, 이메일·전화번호는 받지 않는다)
-- 비밀번호는 Supabase Auth가 암호화(해시)해서 보관한다. 우리 표에는 비밀번호가 없다.
-- 가입하면 "비밀번호 확인용 계정"(아이디@factalarm.invalid)을 하나 만들고, 그 계정을 내 프로필에 연결한다.
-- 로그인하면 지금 폰을 그 프로필에 연결하고, 이 폰에 있던 기록은 합친다.

create table public.profile_accounts (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{4,20}$'),
  credential_user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.profile_accounts enable row level security;

revoke all on public.profile_accounts from anon, authenticated;
grant all on public.profile_accounts to service_role;
grant select (profile_id, username, created_at) on public.profile_accounts to authenticated;

create policy "내 계정 읽기" on public.profile_accounts
  for select to authenticated using (profile_id = public.current_profile_id());

-- 가입: 새로 만든 확인용 계정이 자동으로 만든 빈 프로필을 지우고, 지금 프로필에 연결한다.
create function public.attach_account(p_credential_user_id uuid, p_profile_id uuid, p_username text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  empty_profile_id uuid;
begin
  if exists (select 1 from public.profile_accounts where profile_id = p_profile_id) then
    raise exception 'already_has_account';
  end if;

  select profile_id into empty_profile_id
  from public.profile_devices
  where auth_user_id = p_credential_user_id;

  update public.profile_devices
  set profile_id = p_profile_id
  where auth_user_id = p_credential_user_id;

  if empty_profile_id is not null and empty_profile_id <> p_profile_id then
    delete from public.profiles where id = empty_profile_id;
  end if;

  insert into public.profile_accounts (profile_id, username, credential_user_id)
  values (p_profile_id, p_username, p_credential_user_id);
end;
$$;

-- 로그인: 이 폰 프로필의 기록을 계정 프로필로 옮기고, 이 폰을 계정 프로필에 연결한다.
-- (복구 코드로 기록 옮기기와 같은 방식)
create function public.merge_into_account(p_from_profile_id uuid, p_to_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_from_profile_id = p_to_profile_id then
    return;
  end if;
  if exists (select 1 from public.profile_accounts where profile_id = p_from_profile_id) then
    raise exception 'from_profile_has_account';
  end if;

  insert into public.claim_followers (claim_id, user_id, created_at)
  select claim_id, p_to_profile_id, created_at
  from public.claim_followers
  where user_id = p_from_profile_id
  on conflict do nothing;

  update public.claims set created_by = p_to_profile_id where created_by = p_from_profile_id;
  update public.push_subscriptions set user_id = p_to_profile_id where user_id = p_from_profile_id;
  update public.disputes set user_id = p_to_profile_id where user_id = p_from_profile_id;
  update public.evidence_submissions set user_id = p_to_profile_id where user_id = p_from_profile_id;
  update public.profile_devices set profile_id = p_to_profile_id where profile_id = p_from_profile_id;
  delete from public.profiles where id = p_from_profile_id;
end;
$$;

-- 로그아웃: 이 폰만 새 빈 프로필로 옮긴다. 계정의 기록은 그대로 남는다.
-- 이 폰의 푸시 구독도 같이 옮겨서, 로그아웃한 폰으로 계정 알림이 가지 않게 한다.
create function public.detach_device(p_auth_user_id uuid, p_push_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_profile_id uuid;
  new_profile_id uuid;
begin
  select profile_id into old_profile_id
  from public.profile_devices
  where auth_user_id = p_auth_user_id;

  insert into public.profiles default values returning id into new_profile_id;
  update public.profile_devices
  set profile_id = new_profile_id
  where auth_user_id = p_auth_user_id;

  if p_push_endpoint is not null then
    update public.push_subscriptions
    set user_id = new_profile_id
    where endpoint = p_push_endpoint and user_id = old_profile_id;
  end if;
end;
$$;

revoke execute on function public.attach_account(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.merge_into_account(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.detach_device(uuid, text) from public, anon, authenticated;
grant execute on function public.attach_account(uuid, uuid, text) to service_role;
grant execute on function public.merge_into_account(uuid, uuid) to service_role;
grant execute on function public.detach_device(uuid, text) to service_role;
