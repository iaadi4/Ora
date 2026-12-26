"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogError } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { api, errorMessage } from "@/lib/fetcher";
import { plural } from "@/lib/format";

interface EditableJournal {
  id: string;
  title: string;
  content?: string | null;
}

interface JournalFormDialogProps<T> {
  open: boolean;
  onClose: () => void;
  /** Leave out to create a new journal. */
  journal?: EditableJournal;
  /** Also show the note field. */
  withNote?: boolean;
  onSaved: (journal: T) => void;
}

/** Creates a journal, or renames one (and edits its note). */
export function JournalFormDialog<T>({
  open,
  onClose,
  journal,
  withNote = false,
  onSaved,
}: JournalFormDialogProps<T>) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title={journal ? "Edit journal" : "New journal"}
      description={
        journal
          ? undefined
          : "A journal holds recordings on one theme, like a trip or your mornings."
      }
    >
      <JournalForm
        journal={journal}
        withNote={withNote}
        onCancel={onClose}
        onSaved={onSaved}
        saving={saving}
        setSaving={setSaving}
      />
    </Dialog>
  );
}

function JournalForm<T>({
  journal,
  withNote,
  onCancel,
  onSaved,
  saving,
  setSaving,
}: {
  journal?: EditableJournal;
  withNote: boolean;
  onCancel: () => void;
  onSaved: (journal: T) => void;
  saving: boolean;
  setSaving: (saving: boolean) => void;
}) {
  const [title, setTitle] = useState(journal?.title ?? "");
  const [note, setNote] = useState(journal?.content ?? "");
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const saved = await api<T>(
        journal ? `/api/journals/${journal.id}` : "/api/journals",
        {
          method: journal ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            withNote ? { title, content: note } : { title }
          ),
        }
      );
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="journal-title" className="text-sm font-medium">
          Title
        </label>
        <Input
          id="journal-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Morning pages"
          maxLength={80}
          disabled={saving}
          autoFocus
          required
        />
      </div>
      {withNote && (
        <div className="space-y-1.5">
          <label htmlFor="journal-note" className="text-sm font-medium">
            Note
          </label>
          <Textarea
            id="journal-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What this journal is for"
            maxLength={5000}
            rows={5}
            disabled={saving}
            className="font-serif text-lg"
          />
        </div>
      )}
      <DialogError>{error}</DialogError>
      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={!title.trim() || saving}>
          {saving && <LoaderCircle className="animate-spin" />}
          {journal ? "Save changes" : "Create journal"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteJournalDialog({
  open,
  onClose,
  journal,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  journal: { id: string; title: string; entryCount: number };
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const remove = async () => {
    setDeleting(true);
    setError("");
    try {
      await api(`/api/journals/${journal.id}`, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!deleting}
      title={`Delete “${journal.title}”?`}
      description={
        journal.entryCount > 0
          ? `This also deletes its ${plural(journal.entryCount, "recording")} and their transcripts. It can't be undone.`
          : "This can't be undone."
      }
    >
      <div className="space-y-4">
        <DialogError>{error}</DialogError>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={remove} disabled={deleting}>
            {deleting && <LoaderCircle className="animate-spin" />}
            Delete journal
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
