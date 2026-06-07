import "server-only";

const LEGACY_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

// OG 이미지에서 쓰는 ASCII(로그인·숫자·언어명·URL·기호).
// fontFamily를 Noto Sans KR로 통일하므로 이 글자들도 서브셋에 넣어야 네모(tofu)가 안 뜸.
export const OG_ASCII =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@/.,%+#-_· ";

// Google Fonts CSS2 동적 서브셋: "그릴 글자만" 담은 작은 TTF(~수 KB)를 받아옴.
// 레거시 UA여야 woff2 대신 TTF(format truetype)를 받아 Satori(next/og)가 파싱 가능.
// 어느 단계든 실패하면 null → 호출부에서 폰트 없이 폴백(절대 throw 안 함).
export async function loadKoreanSubset(text: string): Promise<ArrayBuffer | null> {
  try {
    const chars = Array.from(new Set(Array.from(text))).join("");
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(
      chars,
    )}`;
    const cssRes = await fetch(cssUrl, {
      headers: { "User-Agent": LEGACY_UA },
      next: { revalidate: 86400 },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const m = css.match(/src: url\(([^)]+)\) format\('(?:truetype|opentype)'\)/);
    if (!m) return null; // woff2만 왔거나 형식 불일치 → 폴백
    const fontRes = await fetch(m[1], { next: { revalidate: 86400 } });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}
