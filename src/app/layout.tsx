import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppTopBar } from "@/components/layout/AppTopBar";
import { AuthProvider } from "@/components/providers/AuthProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Jira",
  description:
    "Project tracking, sprints, and team collaboration powered by Next.js and Supabase.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} min-h-screen bg-jira-canvas font-sans antialiased`}
      >
        <AuthProvider>
          <AppTopBar />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
