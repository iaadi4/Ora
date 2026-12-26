"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Mic, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AddEntryDialog } from "@/components/add-entry-dialog";
import { EntryItem, type Playback } from "@/components/entry-item";
import {
  DeleteJournalDialog,
  JournalFormDialog,
} from "@/components/journal-dialogs";
import { MoodStrip } from "@/components/mood";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem } from "@/components/ui/menu";
import { ApiError, api, errorMessage } from "@/lib/fetcher";
import { formatDate, plural } from "@/lib/format";
import type { Entry, JournalDetail } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; error: string }
  | { status: "ready"; journal: JournalDetail };

type OpenDialog = "add" | "edit" | "delete" | null;

const backLinkClass =
  "inline-flex items-center gap-1.5 rounded text-sm text-ink-soft outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ink";

export default function JournalPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [state, setState] = useState<State>({ status: "loading" });
  const [dialog, setDialog] = useState<OpenDialog>(null);

  // Bumping `attempt` re-runs the fetch for "Try again".
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    let cancelled = false;
    api<JournalDetail>(`/api/journals/${id}`)
      .then((journal) => {
        if (!cancelled) setState({ status: "ready", journal });
      })
      .catch((error) => {
        if (cancelled) return;
        setState(
          error instanceof ApiError && error.status === 404
            ? { status: "missing" }
            : { status: "error", error: errorMessage(error) }
        );
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  // One <audio> element plays whichever entry is active.
  const audio = useRef<HTMLAudioElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);

  const toggle = (entry: Entry) => {
    const player = audio.current;
    if (!player) return;

    if (activeId === entry.id) {
      if (player.paused) {
        player.play().catch(() => toast.error("This recording couldn't be played."));
      } else {
        player.pause();
      }
      return;
    }

    setActiveId(entry.id);
    setCurrentTime(0);
    setMediaDuration(0);
    player.src = entry.audioUrl;
    player.volume = volume;
    player.play().catch(() => toast.error("This recording couldn't be played."));
  };

  const playback: Playback = {
    playing,
    currentTime,
    mediaDuration,
    volume,
    seek: (seconds) => {
      if (audio.current) audio.current.currentTime = seconds;
      setCurrentTime(seconds);
    },
    setVolume: (next) => {
      if (audio.current) audio.current.volume = next;
      setVolumeState(next);
    },
  };

  if (state.status === "loading") {
    return (
      <div aria-busy className="animate-pulse">
        <div className="h-4 w-24 rounded bg-wash" />
        <div className="mt-6 h-11 w-2/3 rounded bg-wash" />
        <div className="mt-3 h-4 w-48 rounded bg-wash" />
        <div className="mt-12 h-64 rounded-sheet bg-sheet shadow-sheet" />
      </div>
    );
  }

  if (state.status === "missing" || state.status === "error") {
    const missing = state.status === "missing";
    return (
      <div className="rounded-sheet bg-sheet px-6 py-10 shadow-sheet sm:px-10">
        <h1 className="text-2xl font-semibold tracking-tight">
          {missing ? "This journal isn't here" : "The journal didn't load"}
        </h1>
        <p className="mt-2 text-ink-soft" role={missing ? undefined : "alert"}>
          {missing
            ? "It may have been deleted, or the link is wrong."
            : state.error}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {!missing && <Button onClick={retry}>Try again</Button>}
          <Button variant="outline" asChild>
            <Link href="/journal">All journals</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { journal } = state;
  const setJournal = (next: JournalDetail) =>
    setState({ status: "ready", journal: next });

  return (
    <>
      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setMediaDuration(event.currentTarget.duration)}
        onDurationChange={(event) => setMediaDuration(event.currentTarget.duration)}
      />

      <Link href="/journal" className={backLinkClass}>
        <ArrowLeft className="size-4" />
        All journals
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-2xl">
          <h1 className="break-words text-4xl font-semibold tracking-tight sm:text-5xl">
            {journal.title}
          </h1>
          <p className="mt-3 text-ink-soft">
            {plural(journal.entries.length, "recording")}, started{" "}
            {formatDate(journal.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="lg" onClick={() => setDialog("add")}>
            <Mic />
            Add an entry
          </Button>
          <Menu
            label="Journal options"
            triggerClassName="size-12 justify-center border border-line-strong bg-sheet"
            trigger={<MoreHorizontal className="size-4" />}
          >
            <MenuItem onSelect={() => setDialog("edit")} icon={<Pencil />}>
              Edit title and note
            </MenuItem>
            <MenuItem
              onSelect={() => setDialog("delete")}
              icon={<Trash2 />}
              destructive
            >
              Delete journal
            </MenuItem>
          </Menu>
        </div>
      </div>

      {journal.content ? (
        <p className="mt-8 max-w-[62ch] whitespace-pre-wrap font-serif text-xl leading-relaxed">
          {journal.content}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setDialog("edit")}
          className="mt-6 cursor-pointer rounded font-serif text-lg italic text-ink-soft underline decoration-line-strong underline-offset-4 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ink"
        >
          Add a note about this journal
        </button>
      )}

      {journal.entries.length > 0 && (
        <MoodStrip
          className="mt-10 h-14"
          max={120}
          // Entries arrive newest first; the strip reads oldest to newest.
          moods={[...journal.entries].reverse().map((entry) => ({
            label: entry.sentiment?.label ?? null,
            duration: entry.duration,
          }))}
        />
      )}

      <section className="mt-8" aria-labelledby="entries-heading">
        <h2 id="entries-heading" className="sr-only">
          Entries
        </h2>
        {journal.entries.length === 0 ? (
          <div className="rounded-sheet bg-sheet px-6 py-10 shadow-sheet sm:px-10">
            <h3 className="text-2xl font-semibold tracking-tight">
              Nothing recorded yet
            </h3>
            <p className="mt-2 max-w-prose text-ink-soft">
              Record straight from your microphone, or upload a voice memo you
              already have.
            </p>
            <Button className="mt-6" onClick={() => setDialog("add")}>
              <Mic />
              Add an entry
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-sheet bg-sheet shadow-sheet">
            {journal.entries.map((entry) => (
              <EntryItem
                key={entry.id}
                entry={entry}
                journalTitle={journal.title}
                playback={activeId === entry.id ? playback : null}
                onToggle={() => toggle(entry)}
                onUpdated={(updated) =>
                  setJournal({
                    ...journal,
                    entries: journal.entries.map((existing) =>
                      existing.id === updated.id ? updated : existing
                    ),
                  })
                }
              />
            ))}
          </ul>
        )}
      </section>

      <AddEntryDialog
        open={dialog === "add"}
        onClose={() => setDialog(null)}
        journalId={journal.id}
        onAdded={(entry) => {
          setJournal({ ...journal, entries: [entry, ...journal.entries] });
          setDialog(null);
          toast.success("Entry saved");
        }}
      />
      <JournalFormDialog<JournalDetail>
        open={dialog === "edit"}
        onClose={() => setDialog(null)}
        journal={journal}
        withNote
        onSaved={(saved) => {
          setJournal(saved);
          setDialog(null);
        }}
      />
      <DeleteJournalDialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        journal={{
          id: journal.id,
          title: journal.title,
          entryCount: journal.entries.length,
        }}
        onDeleted={() => {
          toast.success("Journal deleted");
          router.push("/journal");
        }}
      />
    </>
  );
}
