import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hỏi thăm sau nhận nuôi",
  description: "Cho trung tâm biết bé đang thế nào sau khi về nhà mới.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
