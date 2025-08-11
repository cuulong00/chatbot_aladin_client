import type { Metadata } from "next";
import "./globals.css";
import { Inter } from "next/font/google";
import React from "react";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AuthProvider } from "@/providers/Auth";
import { FetchInterceptorProvider } from "@/providers/FetchInterceptor";

const inter = Inter({
  subsets: ["latin"],
  preload: true,
  display: "swap",
});

export const metadata: Metadata = {
  title: "Agent Chat",
  description: "Agent Chat UX by LangChain",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (typeof window !== 'undefined') {
    // Debug: log API URL once on client
    // eslint-disable-next-line no-console
    console.log('DEBUG NEXT_PUBLIC_API_URL =', process.env.NEXT_PUBLIC_API_URL);
  }
  return (
    <html lang="en">
      <body className={inter.className}>
        <FetchInterceptorProvider>
          <AuthProvider>
            <NuqsAdapter>{children}</NuqsAdapter>
          </AuthProvider>
        </FetchInterceptorProvider>
      </body>
    </html>
  );
}
