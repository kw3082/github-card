import { NextRequest } from "next/server";
import { getUser, getRepos, getEvents } from "@/lib/github";
import { buildCard } from "@/lib/analyze";
import type { CardResponse } from "@/lib/types";

// GitHub username 규칙: 영숫자·하이픈, 1~39자. 형식이 틀리면 GitHub를 부르기 전에 차단.
const USERNAME_RE = /^[a-zA-Z0-9-]{1,39}$/;

function json(body: CardResponse, status: number): Response {
  return Response.json(body, { status });
}

// 브라우저는 GitHub가 아니라 "이 엔드포인트"만 호출 → GitHub 토큰/호출은 서버에만 머무름.
export async function GET(request: NextRequest): Promise<Response> {
  const username = request.nextUrl.searchParams.get("username")?.trim() ?? "";

  if (!USERNAME_RE.test(username)) {
    return json({ ok: false, error: "올바른 GitHub username을 입력해 주세요." }, 400);
  }

  const userRes = await getUser(username);
  if (!userRes.ok) {
    if (userRes.status === 404) {
      return json({ ok: false, error: `'${username}' 사용자를 찾을 수 없어요.` }, 404);
    }
    if (userRes.status === 403 || userRes.status === 429) {
      return json(
        { ok: false, error: "GitHub 요청 한도를 초과했어요. 잠시 후 다시 시도해 주세요." },
        429,
      );
    }
    return json({ ok: false, error: "GitHub에서 데이터를 가져오지 못했어요." }, 502);
  }

  // 보조 데이터는 병렬로(서로 의존 없음). 실패해도 빈 배열이라 카드는 정상 생성.
  const [repos, events] = await Promise.all([
    getRepos(username),
    getEvents(username),
  ]);

  const card = buildCard(userRes.data, repos, events);
  return json({ ok: true, card }, 200);
}
