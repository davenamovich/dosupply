import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import CompanyProvider from "@/components/company/company-provider";
import { serverCompany } from "@/lib/company";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export function generateMetadata(): Metadata {
  const company = serverCompany();
  const title = `${company.name} × Plunder & Riffle — AI Marketing Engine`;
  return {
    title,
    description: `One product or topic in; social posts, video scripts, email, SEO copy and a sales agent out — grounded in ${company.name}'s own facts.`,
    keywords: [company.name, "Plunder & Riffle", "AI marketing", company.industry, "content engine"].filter(Boolean),
    authors: [{ name: "Dave — Founder, Plunder & Riffle" }],
    openGraph: {
      title,
      description:
        "An interactive demonstration of an AI-powered marketing content engine, configurable for any company.",
      type: "website",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <CompanyProvider initialCompany={serverCompany()}>{children}</CompanyProvider>
        <Toaster />
      </body>
    </html>
  );
}
