import "server-only"; // 이 파일이 클라이언트 번들에 섞이면 빌드 실패 → 토큰/호출을 서버에 가둠
import type { GitHubUser, GitHubRepo, GitHubEvent } from "./types";

const API = "https://api.github.com";

// user 호출 결과: 실패 시 HTTP 상태코드를 함께 넘겨 친절한 메시지를 만들 수 있게 함.
type UserResult =
  | { ok: true; data: GitHubUser }
  | { ok: false; status: number };

// 토큰이 있으면 Authorization을 붙여 rate limit을 60→5,000/시간으로 상향.
// 토큰이 없어도 공개 데이터는 읽히되 한도가 낮습니다.
function headers(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-card",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

// 공통 GET. revalidate: 3600 → 같은 URL(=같은 username) 응답을 1시간 캐싱(중복 호출 방지).
async function ghGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: headers(),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getUser(username: string): Promise<UserResult> {
  try {
    const res = await fetch(`${API}/users/${encodeURIComponent(username)}`, {
      headers: headers(),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: (await res.json()) as GitHubUser };
  } catch {
    return { ok: false, status: 0 }; // 네트워크 오류
  }
}

// repos/events는 보조 데이터 — 실패해도 빈 배열로 graceful 처리(카드는 그래도 나옴).
export async function getRepos(username: string): Promise<GitHubRepo[]> {
  const data = await ghGet<GitHubRepo[]>(
    `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`,
  );
  return data ?? [];
}

export async function getEvents(username: string): Promise<GitHubEvent[]> {
  const u = encodeURIComponent(username);
  const all: GitHubEvent[] = [];
  // 공개 이벤트 타임라인은 최근 30일·최대 300건 → per_page=100 × 최대 3페이지.
  for (let page = 1; page <= 3; page++) {
    const data = await ghGet<GitHubEvent[]>(
      `/users/${u}/events/public?per_page=100&page=${page}`,
    );
    if (!data || data.length === 0) break; // 에러(null) 또는 빈 페이지 → 끝
    all.push(...data);
    if (data.length < 100) break; // 마지막 페이지 → 다음 호출 불필요
  }
  return all;
}

// 한 레포의 언어별 바이트 수 ({ "Java": 12345, "CSS": 678 }). 실패 시 null.
async function getRepoLanguages(
  owner: string,
  repo: string,
): Promise<Record<string, number> | null> {
  return ghGet<Record<string, number>>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`,
  );
}

// 상위 N개(star→최근순) 비-fork 레포의 언어 바이트를 합산.
// N+1 호출을 N=12로 묶어 레포가 많아도(최대 100개) 호출 수가 폭발하지 않게 함.
const TOP_N_FOR_LANGUAGES = 12;
export async function getTopLanguageBytes(
  username: string,
  repos: GitHubRepo[],
): Promise<Record<string, number>> {
  const picks = repos
    .filter((r) => !r.fork)
    .sort(
      (a, b) =>
        b.stargazers_count - a.stargazers_count ||
        new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime(),
    )
    .slice(0, TOP_N_FOR_LANGUAGES);
  const maps = await Promise.all(
    picks.map((r) => getRepoLanguages(username, r.name)),
  );
  const merged: Record<string, number> = {};
  for (const m of maps) {
    if (!m) continue; // 실패한 호출은 건너뜀(graceful)
    for (const [lang, bytes] of Object.entries(m)) {
      merged[lang] = (merged[lang] ?? 0) + bytes;
    }
  }
  return merged;
}
