import type { CardData } from "@/lib/types";

// 분석 결과(CardData)를 받아 "공유하고 싶은 한 장"으로 그리는 순수 표시 컴포넌트.
export default function ProfileCard({ data }: { data: CardData }) {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-line bg-card p-6 shadow-xl">
      {/* 헤더: 아바타 + 이름 */}
      <div className="flex items-center gap-4">
        {/* 외부(avatars.githubusercontent.com) 이미지라 next/image 설정 없이 <img> 사용 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.avatarUrl}
          alt={`${data.login} 아바타`}
          crossOrigin="anonymous"
          width={56}
          height={56}
          className="h-14 w-14 rounded-full border border-line"
        />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-foreground">{data.name}</p>
          <p className="truncate text-sm text-subtle">@{data.login}</p>
        </div>
      </div>

      {/* 개발자 유형 타이틀 */}
      <p className="mt-4 inline-block rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-sm font-medium text-accent">
        {data.title}
      </p>

      {data.bio && (
        <p className="mt-3 text-sm leading-relaxed text-muted">{data.bio}</p>
      )}

      {/* 숫자 통계 3종 */}
      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        <Stat label="public repos" value={data.publicRepos} />
        <Stat label="받은 star" value={data.totalStars} />
        <Stat label="followers" value={data.followers} />
      </div>

      {/* 주력 언어 비율 막대 */}
      {data.topLanguages.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-subtle">
            주력 언어
          </p>
          <ul className="mt-2 space-y-2">
            {data.topLanguages.map((lang) => (
              <li key={lang.name}>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground">{lang.name}</span>
                  <span className="font-mono text-subtle">{lang.percent}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${lang.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.topRepo && (
        <p className="mt-4 text-sm text-muted">
          ⭐ 대표 레포 <span className="text-foreground">{data.topRepo.name}</span>{" "}
          <span className="font-mono text-subtle">({data.topRepo.stars})</span>
        </p>
      )}

      {/* 활동 시간대 */}
      <div className="mt-4 rounded-lg border border-line bg-background/40 p-3 text-sm">
        <p className="text-muted">
          가장 활발한 시간대:{" "}
          <span className="text-foreground">{data.peakHourLabel}</span>
        </p>
        {data.basedOnEvents ? (
          <p className="mt-1 text-xs text-subtle">
            최근 공개 활동 {data.recentEventCount}건 기준 (KST) · 주말 비중{" "}
            {data.weekendRatio}%
            {data.lastActive && ` · 마지막 활동 ${data.lastActive}`}
          </p>
        ) : (
          <p className="mt-1 text-xs text-subtle">
            최근 30일 공개 활동이 적어 시간대 분석은 생략했어요.
          </p>
        )}
      </div>

      {/* 푸터 */}
      <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-subtle">
        <span>가입 {data.joinedYear}</span>
        <span className="font-mono">github.com/{data.login}</span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-background/40 py-2">
      <p className="font-mono text-lg font-semibold text-foreground">
        {value.toLocaleString()}
      </p>
      <p className="text-[11px] text-subtle">{label}</p>
    </div>
  );
}
