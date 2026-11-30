-- 등록 직후 "바로 확인" 결과: 소문을 작은 주장으로 나누고 이미 나온 기사와 맞춰 본 것.
-- 기사 제목·언론사·링크만 담고 본문은 담지 않는다. 서버(관리자 키)만 쓴다.
alter table public.claims
  add column breakdown jsonb;
