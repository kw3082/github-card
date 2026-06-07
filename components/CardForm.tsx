"use client"; // 입력 상태·클릭·fetch가 필요 → 클라이언트 컴포넌트

import { useState } from "react";
import type { CardData, CardResponse } from "@/lib/types";
import ProfileCard from "./ProfileCard";

export default function CardForm() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [card, setCard] = useState<CardData | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = username.trim();
    if (!name || loading) return;

    setLoading(true);
    setError(null);
    setCard(null);

    try {
      // GitHub가 아니라 우리 서버(/api/card)를 호출 → 토큰은 브라우저에 안 나감
      const res = await fetch(`/api/card?username=${encodeURIComponent(name)}`);
      const data: CardResponse = await res.json();
      if (data.ok) setCard(data.card);
      else setError(data.error);
    } catch {
      setError("네트워크 오류가 발생했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setLoading(false);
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

      {error && (
        <p className="w-full rounded-lg border border-line bg-card px-3 py-2 text-center text-sm text-muted">
          {error}
        </p>
      )}

      {card && <ProfileCard data={card} />}
    </div>
  );
}
