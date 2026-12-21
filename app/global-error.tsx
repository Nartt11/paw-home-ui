"use client";

import "./globals.css";

import Link from "next/link";

import { Button } from "@/components/ui/button";

// Replaces the root layout when it fails, so it brings its own <html>, <body> and styles.
export default function GlobalError({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html lang="vi">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-sans antialiased">
        <title>Đã có lỗi xảy ra | Paw Home</title>
        <h1 className="text-2xl font-semibold">Đã có lỗi xảy ra</h1>
        <p className="text-muted-foreground">
          Paw Home đang gặp sự cố. Bạn thử lại sau ít phút nhé.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => unstable_retry()}>Thử lại</Button>
          <Button asChild variant="outline">
            <Link href="/">Về trang chủ</Link>
          </Button>
        </div>
      </body>
    </html>
  );
}
