import "server-only";
import { cache } from "react";
import { getUser, getRepos, getEvents, getTopLanguageBytes } from "./github";
import { buildCard } from "./analyze";
import type { CardData } from "./types";

// GitHub username 규칙(영숫자·하이픈, 1~39자). 여러 라우트에서 공유.
export const USERNAME_RE = /^[a-zA-Z0-9-]{1,39}$/;

export type CardResult =
  | { ok: true; card: CardData }
  | { ok: false; status: number };

// 카드 생성 파이프라인: getUser → (repos·events 병렬) → languages → buildCard.
// react cache로 "한 요청" 안에서 중복 호출 제거(예: /u/[username] 페이지와
// 그 generateMetadata가 같은 결과를 공유). 서로 다른 요청 간 중복은
// lib/github.ts의 fetch 1h 캐시(revalidate)가 막아줌.
export const getCard = cache(async (username: string): Promise<CardResult> => {
  const userRes = await getUser(username);
  if (!userRes.ok) return { ok: false, status: userRes.status };

  const [repos, events] = await Promise.all([
    getRepos(username),
    getEvents(username),
  ]);
  // languages는 repos 목록이 있어야 하므로 그 다음에.
  const langBytes = await getTopLanguageBytes(username, repos);

  return { ok: true, card: buildCard(userRes.data, repos, events, langBytes) };
});
