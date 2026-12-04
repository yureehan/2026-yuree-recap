import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "2026 YUREE recap",
  description: "2026 YUREE 덕질 연말결산",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body
        className="min-h-screen bg-[#F3F3F2] text-[#1A1A1A] antialiased selection:bg-[#222222] selection:text-white"
        style={{
          fontFamily:
            '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}