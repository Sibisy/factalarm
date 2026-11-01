# 팩트알림 (가칭)

인스타그램에서 의심 가는 게시물을 공유해 두면, 나중에 관련 언론사의 정정·반박 보도가 나왔을 때 알려주는 안드로이드용 웹앱이야.
디지털새싹 해커톤 CODE 트랙 3 프로젝트이고, 앱은 진실을 판정하지 않고 증거의 단계만 보여줘.

- 서비스 주소: https://factalarm.vercel.app
- 전체 기획: [`SPEC.md`](SPEC.md)
- AI 개발 도구 규칙: [`CLAUDE.md`](CLAUDE.md)

## 처음 실행하기

준비물: [Node.js](https://nodejs.org) LTS, [Git](https://git-scm.com), 저장소 협업자 권한

```bash
git clone https://github.com/Sibisy/factalarm.git
cd factalarm
npm install
```

`.env.example`을 복사해서 `.env.local`을 만들고 값을 채운 뒤 실행해.

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 열고, 홈의 내 기록이 정상적으로 나오면 성공이야.

> `.env.local`은 비밀 키 파일이라 GitHub에 올라가지 않아. 값은 팀원에게 직접 받고, 채팅방이나 단체방에 붙여 넣지 마.

## 환경변수

| 이름 | 용도 | 받는 곳 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | DB 주소 | Supabase 프로젝트 설정 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 브라우저용 공개 키 | Supabase API Keys의 publishable 키 |
| `SUPABASE_SERVICE_ROLE_KEY` | 서버 전용 키. DB 전체를 다룰 수 있어 | Supabase API Keys의 secret 키 |
| `OPENROUTER_API_KEY` | AI 호출 | OpenRouter (각자 발급 권장) |
| `CLAUDE_MODEL` | AI 모델 이름 | `anthropic/claude-haiku-5.5` |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` | 뉴스 검색 (8단계) | 네이버 개발자센터 |
| `NEWS_PROVIDER` | `naver`: 실제 검색, `mock`: 가상 시연. 비우면 시연 모드에서 `mock`, 그 외에는 `naver` | 직접 설정 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | 푸시 알림 | 팀원에게 전달받기 |
| `CRON_SECRET` | 예약 작업 보호 | 팀원에게 전달받기 |
| `DEMO_MODE` | 시연 모드 | `true` |

VAPID 키를 새로 만들면 이미 알림을 켠 폰은 다시 켜야 하니까, 팀에서 같은 값을 써.

실제 네이버 뉴스 검색을 사용하려면 네이버 개발자센터에서 검색 API를 신청하고 `NAVER_CLIENT_ID`와 `NAVER_CLIENT_SECRET`을 채운 뒤 `NEWS_PROVIDER=naver`로 설정하고 서버를 다시 실행해. 네이버는 기사별 언론사 이름을 제공하지 않아 원문 도메인을 출처로 표시해. 검색 실패는 검색 결과 없음으로 처리하지 않아.

## 자주 쓰는 명령어

```bash
npm run dev     # 개발 서버
npm test        # 단위 테스트
npm run lint    # 코드 규칙 검사
npm run build   # 배포용 빌드
npx tsc --noEmit # 타입 검사
```

코드를 올리기 전에 테스트, 린트, 타입 검사를 통과시켜 줘.

## 폴더 구조

```
app/                  화면과 API
  api/claims/[id]/    1차 검색, 시연, 근거 추가
  api/cron/track/     매일 실행되는 추적 작업
  claims/[id]/        주장 상세 화면
  new/                링크로 등록
  share/              인스타 공유 등록 창
  school/             우리 학교 게시판
  settings/           알림, 프로필, 복구 코드
components/           화면 부품
config/sources.ts     출처 등급
lib/
  ai.ts               AI 호출 (OpenRouter)
  pipeline.ts         검색 → 판정 → 단계 계산 → 기록 → 알림
  news/               NewsProvider (현재 MockNewsProvider)
  stage.ts            증거 단계 계산
  clusters.ts         받아쓰기 기사 묶기
  schedule.ts         추적 일정
  clock.ts            현재 시각 (시연용 시간 넘기기 포함)
  push.ts             푸시 발송
  supabase/           DB 연결 (admin.ts는 서버 전용)
public/               manifest.json, sw.js, 아이콘
supabase/migrations/  DB 변경 SQL
```

## DB 변경하기

공유 DB를 쓰고 있어서 테이블을 바꾸면 모두에게 영향이 가.

1. `supabase/migrations/`에 다음 번호로 SQL 파일을 만들어. 이미 실행한 파일은 고치지 마.
2. 팀원에게 알리고 Supabase의 SQL Editor에서 **새 파일만** 실행해.
3. 코드와 SQL 파일을 함께 올려.

현재 `0001`부터 `0006`까지 실행되어 있어. 새 Supabase 프로젝트를 만들 때는 번호 순서대로 전부 실행하고, Authentication에서 Anonymous Sign-Ins를 켜.

## 같이 개발하는 규칙

- `git pull`을 먼저 하고 작업을 시작해.
- 기능마다 브랜치를 만들어. 예: `git switch -c feature/naver-news`
- 작업이 끝나면 브랜치를 올리고 Pull Request로 서로 확인한 뒤 `main`에 합쳐. `main`에 합치면 자동으로 실제 서비스에 배포돼.
- 같은 파일을 동시에 고치지 않게 작업을 미리 나눠.
- 커밋 이메일은 GitHub 계정과 연결된 주소여야 해. 다르면 Vercel이 배포를 막아. GitHub의 Email 설정에 있는 noreply 주소를 쓰는 게 안전해.
  ```bash
  git config user.name "내깃허브아이디"
  git config user.email "번호+내깃허브아이디@users.noreply.github.com"
  ```
- 현재 Vercel은 무료 Hobby 플랜이라 다른 사람의 커밋 배포가 막힐 수 있어. 막히면 저장소 소유자가 PR을 합치거나 다시 배포해.

## 꼭 지켜야 할 것

`CLAUDE.md`와 `SPEC.md` 9장이 기준이야. 특히 아래는 지켜 줘.

- 인스타그램 페이지를 긁어오지 않고 링크만 저장해.
- 기사 본문을 저장하지 않아. 제목, 짧은 요약, 링크만 저장해.
- AI 판단만으로 "거짓", "가짜"라고 표시하지 않아.
- 닉네임과 학교 코드 외의 개인정보를 받지 않아.
- 시연 데이터에 실제 언론사 이름이나 실제 기사 문장을 지어내지 않아.
- API 키는 서버 코드에서만 쓰고, 현재 시각은 `lib/clock.ts`로만 얻어.
- 테스트 데이터를 지울 때는 내가 만든 게시물만 지워. 가상 기사는 여러 주장이 함께 쓰고 있어.

## 시연 방법

`DEMO_MODE=true`면 상세 화면에 시연 패널이 나와. 아래 가상 시나리오는 `NEWS_PROVIDER=mock` 또는 비어 있는 경우에만 작동해.

- **시나리오 1:** `김정은이 사망했다`처럼 문장으로 등록하고 [+1일] 3번, [+7일]을 눌러. 📰 관련 보도 → ⚠️ 반박 1곳 → 🔴 여러 언론이 반박으로 바뀌고 바로잡기 카드가 나와.
- **시나리오 2:** 다른 내용을 등록하고 [+7일]을 눌러. "1주일이 지났지만 아직 검증되지 않았어요" 알림이 와.

`김정은` 한 단어처럼 문장이 아니면 AI가 판단할 주장이 없어서 단계가 바뀌지 않아. 가상 검색에서는 시나리오 1의 내용만 기사가 나와.

## 진행 상황

- 완료: 1~7단계 (공유 등록, 검색·판정, 추적, 푸시, 바로잡기 카드, 통계, 학교 게시판, 근거 추가, 이의 제기, 복구 코드)
- 다음: 네이버 API 키 설정과 실제 검색·전체 실기기 테스트
- 선택: 9단계 캡처 첨부로 주장 추출

### 남은 일

- [ ] 네이버 뉴스 API 키 설정 및 실제 검색 확인
- [ ] 등록 화면에 "문장으로 적어 주세요" 안내
- [ ] 바로잡기 카드 AI가 기사에 없는 내용을 덧붙이지 않게 프롬프트 강화
- [ ] 관련 있는 기사를 학생이 냈을 때 "판단 보류 · 학생 제출" 실제 확인
- [ ] 복구 코드를 실제 폰 두 대로 확인
- [ ] Vercel Cron이 매일 오전 9시에 자동 실행되는지 확인
- [ ] 온보딩 화면과 전체 디자인을 다듬기
- [ ] Vercel의 `VAPID_PRIVATE_KEY`, `CRON_SECRET`을 Secret 형식으로 변경
