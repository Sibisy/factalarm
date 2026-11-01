-- 추적할 때마다 AI를 다시 부르지 않도록 검색어를 저장한다.
alter table public.claims add column search_keywords text[];
