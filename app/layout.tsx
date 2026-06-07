import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "./globals.css";

// 숫자(star 수·언어 비율 등)에 쓸 고정폭 폰트. globals.css의 --font-mono로 연결됩니다.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GitHub 프로필 분석 카드",
  description:
    "GitHub username으로 만드는 개발자 프로필 카드. 주력 언어·받은 star·활동 시간대를 분석해 한 장으로.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
