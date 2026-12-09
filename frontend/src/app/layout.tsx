import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import { SiteHeader } from "@/components/site-header";
import { Loading } from "@/components/ui";
import { Suspense } from "react";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display-face", subsets: ["latin"] });
const body = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Open Vetting", template: "%s · Open Vetting" },
  description:
    "Build role-specific screening tests with AI, send candidates a link, and compare scored results.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SessionProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
            {/* Route params stream in at request time; the shell prerenders. */}
            <Suspense fallback={<Loading />}>{children}</Suspense>
          </main>
        </SessionProvider>
      </body>
    </html>
  );
}
