"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Plus, Search } from "lucide-react";

import { useJournalActions } from "@/components/journal-actions";
import { JournalCard, JournalCardSkeleton } from "@/components/journal-card";
import { JournalFormDialog } from "@/components/journal-dialogs";
import { Button } from "@/components/ui/button";
import { Input, fieldClassName } from "@/components/ui/input";
import { useJournals } from "@/hooks/use-journals";
import { plural } from "@/lib/format";
import type { JournalSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type Sort = "active" | "created" | "title";
type Layout = "card" | "row";

const time = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

export default function JournalsPage() {
  const router = useRouter();
  const { status, journals, error, reload } = useJournals();
  const actions = useJournalActions(reload);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("active");
  const [layout, setLayout] = useState<Layout>("card");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = needle
      ? journals.filter((journal) => journal.title.toLowerCase().includes(needle))
      : [...journals];
    return matches.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "created") return time(b.createdAt) - time(a.createdAt);
      return (
        Math.max(time(b.lastEntryAt), time(b.updatedAt)) -
        Math.max(time(a.lastEntryAt), time(a.updatedAt))
      );
    });
  }, [journals, query, sort]);

  const grid =
    layout === "card" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Journals
          </h1>
          {status === "ready" && journals.length > 0 && (
            <p className="mt-2 text-ink-soft">
              {plural(journals.length, "journal")},{" "}
              {plural(
                journals.reduce((sum, journal) => sum + journal.entryCount, 0),
                "recording"
              )}
            </p>
          )}
        </div>
        <Button size="lg" onClick={() => setCreating(true)}>
          <Plus />
          New journal
        </Button>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
          />
          <Input
            type="search"
            aria-label="Search journals by title"
            placeholder="Search by title"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          Sort by
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as Sort)}
            className={cn(fieldClassName, "h-11 w-auto cursor-pointer pr-8 text-sm")}
          >
            <option value="active">Last active</option>
            <option value="created">Date created</option>
            <option value="title">Title</option>
          </select>
        </label>
        <div
          role="group"
          aria-label="Layout"
          className="flex gap-1 rounded-control bg-wash p-1"
        >
          {(
            [
              { id: "card", label: "Grid", icon: LayoutGrid },
              { id: "row", label: "List", icon: List },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              aria-pressed={layout === option.id}
              onClick={() => setLayout(option.id)}
              className={cn(
                "inline-flex size-9 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ink",
                layout === option.id
                  ? "bg-sheet text-ink shadow-sm"
                  : "text-ink-soft hover:text-ink"
              )}
            >
              <option.icon className="size-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {status === "loading" && (
          <div className={grid}>
            {[0, 1, 2].map((index) => (
              <JournalCardSkeleton key={index} layout={layout} />
            ))}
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
            <h2 className="text-2xl font-semibold tracking-tight">
              No journals yet
            </h2>
            <p className="mt-2 max-w-prose text-ink-soft">
              Make one for anything you want to talk through, then add
              recordings to it.
            </p>
            <Button className="mt-6" onClick={() => setCreating(true)}>
              <Plus />
              New journal
            </Button>
          </div>
        )}

        {status === "ready" && journals.length > 0 && visible.length === 0 && (
          <p className="py-10 text-ink-soft">
            No journal titles contain “{query.trim()}”.{" "}
            <button
              type="button"
              onClick={() => setQuery("")}
              className="cursor-pointer rounded text-ink underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-2 focus-visible:ring-ink"
            >
              Clear search
            </button>
          </p>
        )}

        {status === "ready" && visible.length > 0 && (
          <div className={grid}>
            {visible.map((journal) => (
              <JournalCard
                key={journal.id}
                journal={journal}
                layout={layout}
                onRename={actions.onRename}
                onDelete={actions.onDelete}
              />
            ))}
          </div>
        )}
      </div>

      <JournalFormDialog<JournalSummary>
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(journal) => router.push(`/journal/${journal.id}`)}
      />
      {actions.dialogs}
    </>
  );
}
