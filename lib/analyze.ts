// GitHub 원본 응답 → 카드 데이터로 가공하는 "순수 함수"들.
// (네트워크/상태 없음 → 테스트·이해가 쉬움. 서버에서만 호출됨)
import type {
  GitHubUser,
  GitHubRepo,
  GitHubEvent,
  CardData,
  LanguageStat,
} from "./types";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // 한국 시간 = UTC+9

// UTC ISO 문자열을 KST 기준 시(0~23)·요일(0=일~6=토)로 변환.
// UTC 밀리초에 +9h를 더한 뒤 getUTC*로 읽어 서버 로컬 시간대 영향을 받지 않게 함.
function kstParts(iso: string): { hour: number; day: number } {
  const d = new Date(new Date(iso).getTime() + KST_OFFSET_MS);
  return { hour: d.getUTCHours(), day: d.getUTCDay() };
}

function fmtKSTDate(iso: string): string {
  const d = new Date(new Date(iso).getTime() + KST_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

// 비-fork 레포의 대표 언어를 세어 상위 3개 비율을 계산.
function topLanguages(repos: GitHubRepo[]): LanguageStat[] {
  const counts = new Map<string, number>();
  for (const r of repos) {
    if (r.fork || !r.language) continue;
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, n]) => ({ name, percent: Math.round((n / total) * 100) }));
}

// 언어별 바이트 합({ Java: n, ... }) → 상위 3개 비율. (대표 언어 카운트보다 정확)
function topLanguagesFromBytes(bytes: Record<string, number>): LanguageStat[] {
  const total = Object.values(bytes).reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, n]) => ({ name, percent: Math.round((n / total) * 100) }));
}

// 시간대 버킷(KST). 이벤트 시각을 여기에 분류해 가장 많은 구간을 "주 활동 시간대"로.
const TIME_BUCKETS = [
  { word: "새벽", label: "새벽 (0–6시)", min: 0, max: 6 },
  { word: "아침", label: "아침 (6–11시)", min: 6, max: 11 },
  { word: "한낮", label: "한낮 (11–17시)", min: 11, max: 17 },
  { word: "저녁", label: "저녁 (17–22시)", min: 17, max: 22 },
  { word: "심야", label: "심야 (22–24시)", min: 22, max: 24 },
];

function analyzeTime(events: GitHubEvent[]) {
  const hours: number[] = [];
  let weekend = 0;
  for (const e of events) {
    if (!e.created_at) continue;
    const { hour, day } = kstParts(e.created_at);
    hours.push(hour);
    if (day === 0 || day === 6) weekend++;
  }
  const n = hours.length;
  if (n === 0) {
    return { word: "", label: "활동 데이터 부족", weekendRatio: 0, count: 0 };
  }
  const bucketCounts = TIME_BUCKETS.map(
    (b) => hours.filter((h) => h >= b.min && h < b.max).length,
  );
  const peak = TIME_BUCKETS[bucketCounts.indexOf(Math.max(...bucketCounts))];
  return {
    word: peak.word,
    label: peak.label,
    weekendRatio: Math.round((weekend / n) * 100),
    count: n,
  };
}

// 규칙 기반 "개발자 유형 타이틀". 시간대 단어 + 언어 성향을 조합.
const FRONTEND = new Set(["JavaScript", "TypeScript", "HTML", "CSS", "Vue", "Svelte"]);
const BACKEND = new Set([
  "Java", "Kotlin", "Python", "Go", "Rust", "C#", "Ruby",
  "PHP", "C", "C++", "Scala", "Elixir",
]);

function buildTitle(timeWord: string, langs: LanguageStat[]): string {
  const names = langs.map((l) => l.name);
  const hasFront = names.some((n) => FRONTEND.has(n));
  const hasBack = names.some((n) => BACKEND.has(n));

  let style: string;
  if (hasFront && hasBack) style = "풀스택러";
  else if (hasBack) style = "백엔드러";
  else if (hasFront) style = "프론트엔드러";
  else if (names.length) style = `${names[0]} 개발자`;
  else style = "개발자";

  return timeWord ? `${timeWord} ${style}` : style;
}

export function buildCard(
  user: GitHubUser,
  repos: GitHubRepo[],
  events: GitHubEvent[],
  langBytes: Record<string, number> = {},
): CardData {
  const own = repos.filter((r) => !r.fork);
  // 바이트 합산이 가능하면 그것으로(정확), 비면 대표 언어 카운트로 폴백(graceful).
  const byteLangs = topLanguagesFromBytes(langBytes);
  const langs = byteLangs.length ? byteLangs : topLanguages(repos);
  const totalStars = own.reduce((s, r) => s + r.stargazers_count, 0);
  // 대표 레포: star가 있으면 최다 star 레포, 없으면 가장 최근 푸시 레포(목록은 pushed 정렬).
  const byStars = [...own].sort((a, b) => b.stargazers_count - a.stargazers_count)[0];
  let featuredRepo: CardData["featuredRepo"] = null;
  if (byStars && byStars.stargazers_count > 0) {
    featuredRepo = {
      name: byStars.name,
      stars: byStars.stargazers_count,
      url: byStars.html_url,
      kind: "top",
    };
  } else if (own[0]) {
    featuredRepo = {
      name: own[0].name,
      stars: own[0].stargazers_count,
      url: own[0].html_url,
      kind: "recent",
    };
  }
  const joinedYear = new Date(user.created_at).getUTCFullYear();
  const accountAgeYears = Math.max(0, new Date().getUTCFullYear() - joinedYear);
  const time = analyzeTime(events);
  const lastActiveIso = events.find((e) => e.created_at)?.created_at ?? null;

  return {
    login: user.login,
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    joinedYear,
    accountAgeYears,
    followers: user.followers,
    publicRepos: user.public_repos,
    totalStars,
    topLanguages: langs,
    featuredRepo,
    peakTimeWord: time.word,
    peakHourLabel: time.label,
    weekendRatio: time.weekendRatio,
    lastActive: lastActiveIso ? fmtKSTDate(lastActiveIso) : null,
    recentEventCount: time.count,
    title: buildTitle(time.word, langs),
    basedOnEvents: time.count > 0,
  };
}
