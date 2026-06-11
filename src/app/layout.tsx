import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Folioreport — Automated Client Reports for Web Freelancers",
  description:
    "Send your clients a monthly performance report in zero minutes. Automated PageSpeed, analytics, and uptime reports for freelance web developers and small agencies.",
  keywords: [
    "client reports",
    "web performance",
    "freelance tools",
    "monthly reports",
    "PageSpeed",
    "analytics",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-screen flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
