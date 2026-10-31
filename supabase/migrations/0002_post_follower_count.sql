-- 한 게시물의 주장 여러 개를 팔로우한 학생도 1명으로 센다.
create function public.post_follower_count(target_post_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct followers.user_id)::integer
  from public.claim_followers followers
  join public.claims claims on claims.id = followers.claim_id
  where claims.post_id = target_post_id;
$$;

revoke execute on function public.post_follower_count(uuid) from public, anon;
grant execute on function public.post_follower_count(uuid) to authenticated;
