-- 바로잡기 카드 내용을 저장해서 화면을 열 때마다 AI를 부르지 않게 한다.
alter table public.claims add column correction jsonb;
