@AGENTS.md

# GitHub 프로필 분석 카드 생성기

누구든 GitHub username을 입력하면, 그 사람의 **공개 활동을 분석해 "공유하고 싶은 카드 한 장"** 으로 만들어 주는 독립 웹 제품.
권상웅(IMOONG)의 포트폴리오 사이트와는 **완전히 분리된 별도 프로젝트**(별도 GitHub repo + 별도 Vercel 프로젝트). 나중에 포트폴리오에서 이 제품의 URL을 링크로 연결할 예정.

## 무엇을 분석하나

입력: GitHub username 하나 → 출력: 카드 한 장.
- 주력 언어 top 3 + 비율 (비-fork 레포의 대표 언어 카운트)
- public 레포 수 · 받은 star 합계 · followers
- 가장 활발한 시간대/요일 (**최근 공개 이벤트 최대 100건, KST 기준** — 데이터 적으면 생략)
- 대표 레포(star 최다), 마지막 활동일
- 규칙 기반 "개발자 유형 타이틀" (예: "새벽 풀스택러")

> 솔직한 한계(의도된 설계): GitHub events API는 **최근 30일·최대 300건·공개 활동만** 제공 → 시간대 분석은 "요즘 공개 활동" 기준이지 전 생애 통계가 아님. star는 본인이 만든 레포 기준.

## 기술 스택

- **Next.js 16 (App Router)** + **TypeScript** + **Tailwind CSS v4** + **Vercel** 배포
- 폰트: **Pretendard**(globals.css CDN @import, 본문) + **Geist Mono**(next/font, 숫자·비율)
- 다크 전용. 색은 `globals.css`의 CSS 변수 → Tailwind `@theme`로 매핑. 시맨틱 유틸만 사용: `bg-background` `text-foreground` `text-muted` `text-subtle` `bg-card` `border-line` `text-accent`.

## 핵심 규칙 (꼭 지킬 것)

- **GitHub API는 서버에서만 호출.** 브라우저는 우리 Route Handler(`app/api/card`)만 부르고, 그 안에서만 GitHub를 호출한다. `lib/github.ts`는 맨 위 `import "server-only"`로 클라이언트 번들 혼입을 빌드 타임에 차단.
- **토큰은 환경변수.** 하드코딩 금지. `process.env.GITHUB_TOKEN`만 사용. **`NEXT_PUBLIC_` 접두사 금지**(브라우저 노출됨). 토큰 없어도 동작하되 rate limit 60/시간으로 낮음.
- **결과 캐싱.** 모든 GitHub `fetch`는 `{ next: { revalidate: 3600 } }` → URL(=username)별 1시간 캐싱으로 중복 호출/rate limit 방지. (Next 16에서도 유효한 Data Cache 방식. `cacheComponents`는 쓰지 않음.)
- **Graceful 처리.** 없는 유저(404)·rate limit(403/429)·실패(502)를 친절한 메시지로 응답. 보조 데이터(repos/events) 실패는 빈 배열로 떨어뜨려 카드는 그래도 생성.
- **GitHub 응답은 쓸 필드만** `lib/types.ts`에 interface로 정의(전체 응답을 타이핑하지 않음).
- **서버/DB 의존성 없음.** 정적 + Route Handler(서버리스 함수)만. Vercel 무료(Hobby)에서 그대로 동작.

## 폴더 구조 / 주요 파일

```
app/
  layout.tsx            # 루트 레이아웃: lang=ko, 다크, 폰트, metadata
  page.tsx              # 홈: 제목 + <CardForm/>
  globals.css           # Tailwind + 다크 색 토큰 + @theme(색·폰트) + keep-all
  api/card/route.ts     # Route Handler GET ?username= → { ok, card } | { ok:false, error }
                        #   username 형식 검증 → getUser → (getRepos·getEvents 병렬) → buildCard
components/
  CardForm.tsx          # "use client": 입력 + 버튼 → fetch('/api/card') → 상태(loading/error/card)
  ProfileCard.tsx       # CardData를 받아 그리는 순수 표시용 카드(다크)
lib/
  types.ts              # GitHub 응답(쓸 필드만) + CardData + CardResponse 타입
  github.ts             # server-only. getUser/getRepos/getEvents (토큰·1h 캐싱·graceful)
  analyze.ts            # 순수 함수: 언어 top3·star 합계·시간대(KST)·개발자 타이틀 → buildCard
```

데이터 흐름: 브라우저 `CardForm` → `/api/card`(Route Handler) → `lib/github`(GitHub 호출) → `lib/analyze`(가공) → JSON → `ProfileCard` 렌더.

## 환경변수

| 이름 | 용도 | 위치 |
|------|------|------|
| `GITHUB_TOKEN` | GitHub API rate limit 상향(60→5,000/시간). 공개 데이터만 읽으므로 권한 없는 fine-grained 토큰이면 충분. 없어도 동작(한도 낮음). | 로컬 `.env.local` + Vercel 환경변수. `NEXT_PUBLIC_` 아님(서버 전용). |

`.env.example` 참고. `.env.local`은 `.gitignore`로 커밋되지 않음.

## 명령어

- `npm run dev` 로컬 확인 · `npm run build` 검증 · `npm run start` 프로덕션 로컬

## 앞으로의 방향 (1단계 이후)

- 카드 이미지 저장/다운로드 (예: `html-to-image`나 OG 이미지 생성)
- 시간대 분석 정확도 ↑ (이벤트 페이지네이션으로 최대 300건)
- 언어 비율을 바이트 합산(`/repos/{o}/{r}/languages`)으로 정밀화 (호출 비용과 트레이드오프)
