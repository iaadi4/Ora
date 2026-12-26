"use client";

import Link from "next/link";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import { MoodStrip } from "@/components/mood";
import { Menu, MenuItem } from "@/components/ui/menu";
import { plural, relativeDay } from "@/lib/format";
import type { JournalSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

function activity(journal: JournalSummary, midSentence = false) {
  const text = journal.lastEntryAt
    ? `ast recording ${relativeDay(journal.lastEntryAt)}`
    : `reated ${relativeDay(journal.createdAt)}`;
  const first = journal.lastEntryAt ? "l" : "c";
  return (midSentence ? first : first.toUpperCase()) + text;
}

function count(journal: JournalSummary) {
  return journal.entryCount === 0
    ? "No recordings yet"
    : plural(journal.entryCount, "recording");
}

/** A journal in a grid (`card`) or a list (`row`). The whole thing is a link. */
export function JournalCard({
  journal,
  layout = "card",
  onRename,
  onDelete,
}: {
  journal: JournalSummary;
  layout?: "card" | "row";
  onRename: (journal: JournalSummary) => void;
  onDelete: (journal: JournalSummary) => void;
}) {
  const row = layout === "row";

  return (
    <article
      className={cn(
        "group relative rounded-sheet bg-sheet shadow-sheet transition-shadow focus-within:ring-2 focus-within:ring-ink hover:shadow-pop",
        row ? "flex items-center gap-4 px-5 py-4" : "flex flex-col p-5"
      )}
    >
      <div className={cn("min-w-0", row ? "flex-1" : "pr-8")}>
        <h3 className="truncate text-lg font-semibold tracking-tight">
          <Link
            href={`/journal/${journal.id}`}
            className="outline-none after:absolute after:inset-0 after:rounded-sheet"
          >
            {journal.title}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-ink-soft">
          {count(journal)}
          {row && (
            <span className="hidden sm:inline">, {activity(journal, true)}</span>
          )}
        </p>
      </div>

      <MoodStrip
        moods={journal.moods}
        max={row ? 24 : 36}
        className={row ? "hidden w-44 shrink-0 md:flex" : "mt-6"}
      />

      {!row && <p className="mt-3 text-[13px] text-ink-soft">{activity(journal)}</p>}

      <Menu
        label={`Options for ${journal.title}`}
        className={row ? "shrink-0" : "absolute right-3 top-3"}
        triggerClassName="size-8 justify-center text-ink-soft hover:text-ink"
        trigger={<MoreHorizontal className="size-4" />}
      >
        <MenuItem onSelect={() => onRename(journal)} icon={<Pencil />}>
          Rename
        </MenuItem>
        <MenuItem onSelect={() => onDelete(journal)} icon={<Trash2 />} destructive>
          Delete
        </MenuItem>
      </Menu>
    </article>
  );
}

export function JournalCardSkeleton({ layout = "card" }: { layout?: "card" | "row" }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-sheet bg-sheet shadow-sheet",
        layout === "row" ? "h-[76px]" : "h-[168px]"
      )}
    >
      <div className="space-y-2 p-5">
        <div className="h-5 w-2/5 rounded bg-wash" />
        <div className="h-3.5 w-1/4 rounded bg-wash" />
      </div>
    </div>
  );
}
