"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  DeleteJournalDialog,
  JournalFormDialog,
} from "@/components/journal-dialogs";
import type { JournalSummary } from "@/lib/types";

/**
 * Rename and delete for a list of journals. Pass `onRename` and `onDelete`
 * to each card and render `dialogs` once on the page.
 */
export function useJournalActions(onChanged: () => void) {
  const [renaming, setRenaming] = useState<JournalSummary | null>(null);
  const [deleting, setDeleting] = useState<JournalSummary | null>(null);

  const dialogs = (
    <>
      {renaming && (
        <JournalFormDialog
          open
          journal={renaming}
          onClose={() => setRenaming(null)}
          onSaved={() => {
            setRenaming(null);
            onChanged();
          }}
        />
      )}
      {deleting && (
        <DeleteJournalDialog
          open
          journal={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            toast.success("Journal deleted");
            onChanged();
          }}
        />
      )}
    </>
  );

  return { onRename: setRenaming, onDelete: setDeleting, dialogs };
}
