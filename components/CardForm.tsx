"use client"; // 입력 상태·클릭·fetch·다운로드·복사가 필요 → 클라이언트 컴포넌트

import { useRef, useState } from "react";
import type { CardData, CardResponse } from "@/lib/types";
import ProfileCard from "./ProfileCard";

// 처음 온 사람이 바로 눌러볼 수 있는 예시(클릭하면 즉시 분석).
const EXAMPLES = ["torvalds", "gaearon", "kw3082"];

export default function CardForm() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<CardData | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // 입력 제출과 예시 칩이 공유하는 분석 함수.
  async function analyze(name: string) {
    const u = name.trim();
    if (!u || loading) return;

    setUsername(u); // 칩 클릭 시 입력칸에도 반영
    setLoading(true);
    setError(null);
    setCard(null);
    setCopied(false);

    try {
      // GitHub가 아니라 우리 서버(/api/card)를 호출 → 토큰은 브라우저에 안 나감
      const res = await fetch(`/api/card?username=${encodeURIComponent(u)}`);
      const data: CardResponse = await res.json();
      if (data.ok) setCard(data.card);
      else setError(data.error);
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    analyze(username);
  }

  // 카드 DOM을 PNG로 변환해 내려받기.
  // html-to-image는 필요할 때만 동적 import → 초기 페이지 번들을 키우지 않음.
  async function handleDownload() {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    setError(null);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2, // 레티나 화질
        cacheBust: true, // 아바타 등 캐시 우회로 안정적으로 임베드
        backgroundColor: "#0a0a0b", // 둥근 모서리 바깥을 페이지 배경색으로 채움
      });
      const link = document.createElement("a");
      link.download = `${card?.login ?? "github"}-card.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setError("이미지 생성에 실패했어요. 다시 시도해 주세요.");
    } finally {
      setDownloading(false);
    }
  }

  // 공유 링크(/u/<login>) 복사 — 카톡/트위터에 붙이면 OG 미리보기가 뜸.
  async function copyShareLink() {
    if (!card) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/u/${card.login}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("링크 복사에 실패했어요.");
    }
  }

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <form onSubmit={handleSubmit} className="flex w-full gap-2">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="GitHub username (예: torvalds)"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="GitHub username"
          className="min-w-0 flex-1 rounded-lg border border-line bg-card px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "분석 중…" : "분석"}
        </button>
      </form>

      {/* 결과가 없는 초기/에러 상태에서만 예시 칩 노출 */}
      {!card && !loading && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-subtle">예시</span>
          {EXAMPLES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => analyze(name)}
              className="rounded-full border border-line px-3 py-1 font-mono text-muted transition-colors hover:border-accent/40 hover:text-foreground"
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="w-full rounded-lg border border-line bg-card px-3 py-2 text-center text-sm text-muted">
          {error}
        </p>
      )}

      {card && (
        <div className="flex w-full flex-col items-center gap-4">
          {/* 이 div가 캡처 대상 — 정확히 카드만 PNG로 */}
          <div ref={cardRef} className="w-full">
            <ProfileCard data={card} />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/40 disabled:opacity-50"
            >
              {downloading ? "이미지 생성 중…" : "⬇ 이미지 다운로드"}
            </button>
            <button
              type="button"
              onClick={copyShareLink}
              className="rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-accent/40"
            >
              {copied ? "복사됨 ✓" : "공유 링크 복사"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
