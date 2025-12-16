import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/frontend/providers/QueryProvider";
import { ThemeProvider } from "@/frontend/providers/ThemeProvider";
import { LanguageProvider } from "@/frontend/providers/LanguageProvider";
import { Header } from "@/frontend/components/layout/Header";

const inter = Inter({ subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "TechStore - Premium Tech Accessories",
  description: "Advanced e-commerce cart service with AI-powered recommendations",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} bg-gray-50 dark:bg-gray-900 min-h-screen`}>
        <ThemeProvider>
          <LanguageProvider>
            <QueryProvider>
              <Header />
              <main className="container mx-auto px-4 py-6">
                {children}
              </main>
            </QueryProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
