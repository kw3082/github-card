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
  const data = await ghGet<GitHubEvent[]>(
    `/users/${encodeURIComponent(username)}/events/public?per_page=100`,
  );
  return data ?? [];
}
