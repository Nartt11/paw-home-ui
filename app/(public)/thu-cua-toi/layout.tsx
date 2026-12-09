import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Thú của tôi",
  description: "Các bé bạn đang nuôi: nhận nuôi qua PawHome, cứu rồi giữ lại, hoặc bé nhà bạn.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
