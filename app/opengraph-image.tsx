import { ImageResponse } from "next/og";
import { loadKoreanSubset, OG_ASCII } from "@/lib/og-font";

export const alt = "GitHub 프로필 분석 카드";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 홈페이지(/) 공유 시 보일 브랜드 OG 이미지. 빌드 시 한 번 생성(정적).
export default async function Image() {
  const title = "GitHub 프로필 분석 카드";
  const tagline = "username만 넣으면 공개 활동을 분석해 카드 한 장으로";
  const url = "imoong-gitcard.vercel.app";
  const font = await loadKoreanSubset(OG_ASCII + title + tagline + url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 88,
          background: "#0a0a0b",
          color: "#f4f4f5",
          fontFamily: "Noto Sans KR",
        }}
      >
        <div style={{ display: "flex", fontSize: 70, fontWeight: 700 }}>{title}</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 32, color: "#a1a1aa" }}>
          {tagline}
        </div>
        <div style={{ display: "flex", marginTop: 56, fontSize: 26, color: "#22d3ee" }}>
          {url}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font
        ? [{ name: "Noto Sans KR", data: font, weight: 700 as const, style: "normal" as const }]
        : [],
    },
  );
}
