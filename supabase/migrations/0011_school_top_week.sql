-- 우리 학교 이번 주 TOP 5: 최근 7일 동안 우리 학교 학생이 새로 "나도 궁금해요"를 누른 수로 순위를 매긴다.
-- 누가 눌렀는지는 돌려주지 않고 숫자만 돌려준다. 숨긴 소문은 뺀다.
create function public.school_top_week()
returns table (
  claim_id uuid,
  claim_text text,
  stage text,
  new_followers integer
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
    count(*)::integer
  from public.claim_followers follows
  join public.profiles students on students.id = follows.user_id
  join public.claims claims on claims.id = follows.claim_id
  where students.school_code = (
    select me.school_code from public.profiles me where me.id = public.current_profile_id()
  )
    and follows.created_at >= now() - interval '7 days'
    and not claims.hidden
  group by claims.id
  order by count(*) desc, max(follows.created_at) desc
  limit 5;
$$;

revoke execute on function public.school_top_week() from public, anon;
grant execute on function public.school_top_week() to authenticated;
