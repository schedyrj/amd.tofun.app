import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: { default: "ToFun Admin", template: "%s · ToFun Admin" },
  description: "ToFun platformasının idarə paneli",
  robots: { index: false, follow: false },
  icons: { icon: "https://tofun.app/assets/img/logo-mark-blue.png", apple: "https://tofun.app/assets/img/logo-mark-blue.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
