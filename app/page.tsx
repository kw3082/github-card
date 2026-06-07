import CardForm from "@/components/CardForm";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center gap-10 px-6 pb-20 pt-24 sm:pt-28">
      <header className="text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          GitHub 프로필 분석 카드
        </h1>
        <p className="mt-4 text-pretty text-muted">
          GitHub username만 넣으면, 공개 활동을 분석해 카드 한 장으로 만들어 드려요.
        </p>
        <p className="mt-2 text-sm text-subtle">
          주력 언어 · 받은 star · 활동 시간대 · 개발자 유형 타이틀
        </p>
      </header>
      <CardForm />
    </main>
  );
}
