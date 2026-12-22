import type { Metadata } from "next";
import { Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Providers } from "@/components/providers/Providers";

// Same typefaces as the Flutter app (app_theme.dart): Inter for text, Space Grotesk for headings.
const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-sans" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin", "vietnamese"], variable: "--font-heading-family" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Paw Home",
    default: "Paw Home - Hệ thống cứu trợ và nhận nuôi thú cưng",
  },
  description: "Hệ thống kết nối cứu trợ, quyên góp và nhận nuôi thú cưng tại Việt Nam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={cn(
        "h-full",
        "antialiased",
        inter.variable,
        spaceGrotesk.variable,
        geistMono.variable,
        "font-sans",
      )}
    >
      <body className="min-h-full flex flex-col">
        <Providers> {children} </Providers>
      </body>
    </html>
  );
}
