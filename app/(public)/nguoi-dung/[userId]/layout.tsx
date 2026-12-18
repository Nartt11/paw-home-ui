import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trang người dùng",
  description: "Thông tin công khai, điểm uy tín, nhắn tin và kết bạn với một thành viên PawHome.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
