import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ca của tôi",
  description: "Ca cứu hộ bạn đã báo và ca bạn đang giúp.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
