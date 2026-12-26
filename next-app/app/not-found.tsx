import Link from "next/link";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col px-5">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center pb-24">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          This page doesn&apos;t exist.
        </h1>
        <p className="mt-3 font-serif text-xl text-ink-soft">
          The link may be old, or the address has a typo.
        </p>
        <div className="mt-8">
          <Button size="lg" asChild>
            <Link href="/home">Go to your journals</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
