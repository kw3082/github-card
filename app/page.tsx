import CardForm from "@/components/CardForm";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-10 px-6 py-16">
      <header className="text-center">
        <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          GitHub 프로필 분석 카드
        </h1>
        <p className="mt-3 text-pretty text-muted">
          username을 넣으면 공개 활동을 분석해 카드 한 장으로 만들어 드려요.
        </p>
      </header>
      <CardForm />
    </main>
  );
}
