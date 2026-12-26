"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { useJournalActions } from "@/components/journal-actions";
import { JournalCard, JournalCardSkeleton } from "@/components/journal-card";
import { JournalFormDialog } from "@/components/journal-dialogs";
import { Button } from "@/components/ui/button";
import { useJournals } from "@/hooks/use-journals";
import { authClient } from "@/lib/auth-client";
import type { JournalSummary } from "@/lib/types";

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const noop = () => () => {};

export default function HomePage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { status, journals, error, reload } = useJournals({ top: true });
  const actions = useJournalActions(reload);
  const [creating, setCreating] = useState(false);

  // The server doesn't know the reader's clock, so it renders a neutral
  // greeting and the browser swaps in the right one.
  const greeting = useSyncExternalStore(noop, greetingForNow, () => "Hello");
  const firstName = session?.user?.name?.trim().split(/\s+/)[0];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            {greeting}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="mt-3 font-serif text-xl text-ink-soft">
            What&apos;s on your mind?
          </p>
        </div>
        <Button size="lg" onClick={() => setCreating(true)}>
          <Plus />
          New journal
        </Button>
      </div>

      <section className="mt-14" aria-labelledby="active-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="active-heading" className="text-lg font-semibold tracking-tight">
            Your most active journals
          </h2>
          <Link
            href="/journal"
            className="rounded text-sm underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-2 focus-visible:ring-ink"
          >
            All journals
          </Link>
        </div>

        {status === "loading" && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <JournalCardSkeleton />
            <JournalCardSkeleton />
            <JournalCardSkeleton />
          </div>
        )}

        {status === "error" && (
          <div className="rounded-sheet bg-sheet p-6 shadow-sheet">
            <p role="alert">{error}</p>
            <Button variant="outline" className="mt-4" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {status === "ready" && journals.length === 0 && (
          <div className="rounded-sheet bg-sheet px-6 py-10 shadow-sheet sm:px-10">
            <h3 className="text-2xl font-semibold tracking-tight">
              Start your first journal
            </h3>
            <p className="mt-2 max-w-prose text-ink-soft">
              A journal holds recordings on one theme. Make one, then record or
              upload your first entry.
            </p>
            <Button className="mt-6" onClick={() => setCreating(true)}>
              <Plus />
              New journal
            </Button>
          </div>
        )}

        {status === "ready" && journals.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {journals.map((journal) => (
              <JournalCard
                key={journal.id}
                journal={journal}
                onRename={actions.onRename}
                onDelete={actions.onDelete}
              />
            ))}
          </div>
        )}
      </section>

      <JournalFormDialog<JournalSummary>
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(journal) => router.push(`/journal/${journal.id}`)}
      />
      {actions.dialogs}
    </>
  );
}
