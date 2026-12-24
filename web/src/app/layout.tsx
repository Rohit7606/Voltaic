import type { Metadata } from "next";
import "@fontsource-variable/outfit/index.css";
import "./globals.css";
import { Providers } from "./providers";



export const metadata: Metadata = {
  title: "Voltaic - EV Journey Intelligence",
  description: "Physics-based EV route planning for India",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
