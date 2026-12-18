import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tin nhắn",
  description: "Trò chuyện và bạn bè trên PawHome.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
