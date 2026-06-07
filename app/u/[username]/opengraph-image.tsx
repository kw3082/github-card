import { ImageResponse } from "next/og";
import { getCard } from "@/lib/card";
import { loadKoreanSubset, OG_ASCII } from "@/lib/og-font";

export const alt = "GitHub 프로필 분석 카드";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Params = { params: Promise<{ username: string }> };

const C = {
  bg: "#0a0a0b",
  fg: "#f4f4f5",
  subtle: "#71717a",
  card: "#161618",
  line: "#27272a",
  accent: "#22d3ee",
};

// /u/<username>의 공유 미리보기 PNG. Satori 제약: flexbox + 인라인 스타일만(grid 불가),
// ProfileCard(Tailwind/grid)를 재사용하지 않고 여기서 flex로 다시 그림.
export default async function Image({ params }: Params) {
  const { username } = await params;
  try {
    const result = await getCard(username);
    if (!result.ok) throw new Error("no card");
    const card = result.card;

    // 그릴 글자 전부를 서브셋에 포함(한글 라벨 + 동적 타이틀/이름 + ASCII).
    const labels = "공개 레포 받은 star 팔로워";
    const text =
      OG_ASCII +
      labels +
      card.title +
      card.name +
      "@" +
      card.login +
      card.topLanguages.map((l) => l.name).join("");
    const font = await loadKoreanSubset(text);
    if (!font) throw new Error("no font");

    const stats: [string, number][] = [
      ["공개 레포", card.publicRepos],
      ["받은 star", card.totalStars],
      ["팔로워", card.followers],
    ];

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            background: C.bg,
            color: C.fg,
            padding: 56,
            fontFamily: "Noto Sans KR",
          }}
        >
          {/* 헤더: 아바타 + 이름 */}
          <div style={{ display: "flex", alignItems: "center" }}>
            <img
              src={`${card.avatarUrl}&s=200`}
              width={112}
              height={112}
              style={{ borderRadius: 9999, border: `1px solid ${C.line}` }}
            />
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 28 }}>
              <div style={{ display: "flex", fontSize: 46, fontWeight: 700 }}>{card.name}</div>
              <div style={{ display: "flex", fontSize: 28, color: C.subtle, marginTop: 6 }}>
                @{card.login}
              </div>
            </div>
          </div>

          {/* 개발자 유형 타이틀 */}
          <div style={{ display: "flex", marginTop: 30 }}>
            <div
              style={{
                display: "flex",
                fontSize: 32,
                fontWeight: 700,
                color: C.accent,
                border: `2px solid ${C.accent}`,
                borderRadius: 9999,
                padding: "10px 28px",
              }}
            >
              {card.title}
            </div>
          </div>

          {/* 통계 3종 */}
          <div style={{ display: "flex", marginTop: 34 }}>
            {stats.map(([label, value]) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 210,
                  height: 110,
                  background: C.card,
                  border: `1px solid ${C.line}`,
                  borderRadius: 16,
                  marginRight: 20,
                }}
              >
                <div style={{ display: "flex", fontSize: 42, fontWeight: 700 }}>
                  {value.toLocaleString()}
                </div>
                <div style={{ display: "flex", fontSize: 22, color: C.subtle, marginTop: 6 }}>
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* 주력 언어 막대 (OG는 상위 2개만 — 세로 공간 절약) */}
          <div style={{ display: "flex", flexDirection: "column", marginTop: 30 }}>
            {card.topLanguages.slice(0, 2).map((l) => (
              <div key={l.name} style={{ display: "flex", flexDirection: "column", marginTop: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24 }}>
                  <div style={{ display: "flex" }}>{l.name}</div>
                  <div style={{ display: "flex", color: C.subtle }}>{l.percent}%</div>
                </div>
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    height: 10,
                    background: C.line,
                    borderRadius: 9999,
                    marginTop: 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      width: `${l.percent}%`,
                      height: 10,
                      background: C.accent,
                      borderRadius: 9999,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* 푸터 */}
          <div style={{ display: "flex", marginTop: "auto", fontSize: 24, color: C.subtle }}>
            github.com/{card.login}
          </div>
        </div>
      ),
      {
        ...size,
        fonts: [{ name: "Noto Sans KR", data: font, weight: 700 as const, style: "normal" as const }],
      },
    );
  } catch {
    // 폴백: 텍스트 없이 브랜드 마크만(폰트 불필요) → 절대 깨지지 않음
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: C.bg,
          }}
        >
          <div style={{ display: "flex", width: 160, height: 160, borderRadius: 9999, background: C.accent }} />
        </div>
      ),
      { ...size },
    );
  }
}
