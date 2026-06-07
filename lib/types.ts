// GitHub API 응답에서 "우리가 실제로 쓰는 필드만" 추려 타입화합니다.
// (전체 응답을 다 타이핑하지 않음 — 필요한 것만 명시해 코드가 단순/안전)

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  followers: number;
  public_repos: number;
  created_at: string; // ISO (UTC)
}

export interface GitHubRepo {
  name: string;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  html_url: string;
  pushed_at: string; // ISO. 언어 분석 레포 선정 시 최근순 tiebreak에 사용
}

export interface GitHubEvent {
  type: string | null;
  created_at: string | null; // ISO (UTC)
}

// 카드에 표시할 언어 한 줄.
export interface LanguageStat {
  name: string;
  percent: number; // 0~100 (반올림)
}

// 분석이 끝난 뒤 카드로 넘기는 최종 데이터.
export interface CardData {
  login: string;
  name: string;
  avatarUrl: string;
  bio: string | null;
  joinedYear: number;
  accountAgeYears: number;
  followers: number;
  publicRepos: number;
  totalStars: number; // 본인(비-fork) 레포 star 합계
  topLanguages: LanguageStat[]; // 최대 3개
  featuredRepo: {
    name: string;
    stars: number;
    url: string;
    kind: "top" | "recent"; // top=최다 star, recent=가장 최근 푸시(star 없을 때)
  } | null;
  peakTimeWord: string; // 타이틀용 단어. 예: "새벽" (데이터 없으면 "")
  peakHourLabel: string; // 표시용. 예: "새벽 (0–6시)"
  weekendRatio: number; // 0~100
  lastActive: string | null; // "2026.06.07" (KST)
  recentEventCount: number; // 시간대 분석에 사용한 이벤트 수
  title: string; // 개발자 유형 한 줄. 예: "새벽 풀스택러"
  basedOnEvents: boolean; // 이벤트가 충분해 시간대 분석이 의미 있는지
}

// API 응답 봉투(envelope) — 성공/실패를 한 가지 모양으로 통일.
export type CardResponse =
  | { ok: true; card: CardData }
  | { ok: false; error: string };
