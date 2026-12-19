import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { AppFrame } from "@/components/app-frame";
import { Loading } from "@/components/ui";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"] });
const code = Geist_Mono({ variable: "--font-code", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Open Vetting · AI skills assessments for hiring teams", template: "%s · Open Vetting" },
  description:
    "Build role-specific screening tests with AI, send candidates a link, and compare scored results in a shared hiring pipeline.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${code.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SessionProvider>
          {/* The frame reads the pathname, which streams in at request time on dynamic routes. */}
          <Suspense fallback={<Loading />}>
            <AppFrame>
              <Suspense fallback={<Loading />}>{children}</Suspense>
            </AppFrame>
          </Suspense>
        </SessionProvider>
      </body>
    </html>
  );
}
