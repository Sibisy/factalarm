-- 칭호 알림을 봤는지 (관리자가 준 칭호도 앱을 켜거나 보고 있을 때 알림이 뜨게)
-- seen_at이 비어 있으면 아직 알림을 안 띄운 칭호다. 지금까지 받은 칭호는 본 것으로 친다.
alter table public.user_titles add column seen_at timestamptz;
update public.user_titles set seen_at = earned_at;

create index on public.user_titles (profile_id) where seen_at is null;
