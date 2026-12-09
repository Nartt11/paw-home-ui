import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cộng đồng",
  description: "Kêu gọi giúp đỡ, khoe bé và chia sẻ kinh nghiệm chăm sóc thú cưng.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
