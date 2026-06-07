import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCard, USERNAME_RE } from "@/lib/card";
import ProfileCard from "@/components/ProfileCard";

type Params = { params: Promise<{ username: string }> };

// 공유 링크 미리보기(제목/설명). 같은 요청의 page와 getCard 결과를 react cache로 공유.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params;
  if (!USERNAME_RE.test(username)) {
    return { title: "사용자를 찾을 수 없어요 — GitHub 프로필 분석 카드" };
  }
  const result = await getCard(username);
  if (!result.ok) {
    return { title: `@${username} — GitHub 프로필 분석 카드` };
  }
  const c = result.card;
  return {
    title: `${c.title} · @${c.login} — GitHub 프로필 분석 카드`,
    description: `${c.name}의 GitHub 프로필 분석 — 주력 언어·받은 star·활동 시간대를 한 장으로.`,
    // 동일 세그먼트의 opengraph-image.tsx가 og:image로 자동 연결됨(여기선 안 넣음).
    twitter: { card: "summary_large_image" },
  };
}

// /u/<username> — 공유 가능한 per-user 카드 페이지(사람이 보는 HTML).
export default async function UserPage({ params }: Params) {
  const { username } = await params;
  if (!USERNAME_RE.test(username)) notFound();
  const result = await getCard(username);
  if (!result.ok) notFound();

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center gap-6 px-6 py-16">
      <ProfileCard data={result.card} />
      <a href="/" className="text-sm text-accent hover:underline">
        ← 내 카드도 만들기
      </a>
    </main>
  );
}
