-- 학생이 낸 기사는 표시만 하고 증거 단계 계산에서 뺀다.
alter table public.claim_articles
  add column is_submitted boolean not null default false;
