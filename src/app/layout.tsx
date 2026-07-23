import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { InactivityProvider } from "@/components/inactivity-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ledgr - Personal Finance Tracker",
  description:
    "Track your finances, manage budgets, and achieve your financial goals",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50" suppressHydrationWarning>
        <Providers>
          <InactivityProvider>{children}</InactivityProvider>
        </Providers>
      </body>
    </html>
  );
}
