import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Create account" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Form({ searchParams }: { searchParams: PageProps<"/signup">["searchParams"] }) {
  const sp = await searchParams;
  return <AuthForm mode="signup" nextParam={one(sp.next)} roleParam={one(sp.role)} />;
}

export default function Page({ searchParams }: PageProps<"/signup">) {
  return (
    <Suspense fallback={<Loading />}>
      <Form searchParams={searchParams} />
    </Suspense>
  );
}
