import { NextRequest } from "next/server";
import { getCard, USERNAME_RE } from "@/lib/card";
import type { CardResponse } from "@/lib/types";

function json(body: CardResponse, status: number): Response {
  return Response.json(body, { status });
}

// 브라우저는 GitHub가 아니라 "이 엔드포인트"만 호출 → GitHub 토큰/호출은 서버에만 머무름.
export async function GET(request: NextRequest): Promise<Response> {
  const username = request.nextUrl.searchParams.get("username")?.trim() ?? "";

  if (!USERNAME_RE.test(username)) {
    return json({ ok: false, error: "올바른 GitHub username을 입력해 주세요." }, 400);
  }

  const result = await getCard(username);
  if (!result.ok) {
    if (result.status === 404) {
      return json({ ok: false, error: `'${username}' 사용자를 찾을 수 없어요.` }, 404);
    }
    if (result.status === 403 || result.status === 429) {
      return json(
        { ok: false, error: "GitHub 요청 한도를 초과했어요. 잠시 후 다시 시도해 주세요." },
        429,
      );
    }
    return json({ ok: false, error: "GitHub에서 데이터를 가져오지 못했어요." }, 502);
  }

  return json({ ok: true, card: result.card }, 200);
}
