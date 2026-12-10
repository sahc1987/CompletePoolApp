import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import TestEnvironmentBanner from "@/components/TestEnvironmentBanner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Complete Pool Service Inc.",
  description: "Job scheduling, estimates, and materials for Complete Pool Service Inc.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The font variable must live on <html>: Tailwind's preflight sets
  // `font-family: var(--font-inter), …` on <html>, and an undefined custom
  // property invalidates that declaration entirely — which silently fell back to
  // the browser's default serif.
  return (
    <html lang="en" className={inter.variable}>
      {/* A flex column so each page's <main> (flex-1) fills the screen below
          the test-environment banner instead of adding the banner's height
          as a scrollbar. */}
      <body className="flex min-h-dvh flex-col font-sans">
        <TestEnvironmentBanner />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
