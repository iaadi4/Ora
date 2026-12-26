"use client";

import { useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  FileDown,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";

import { MoodTag } from "@/components/mood";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/fetcher";
import { formatClock, formatEntryTime } from "@/lib/format";
import type { Entry } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Playback state for the one entry that is loaded in the page's player. */
export interface Playback {
  playing: boolean;
  currentTime: number;
  /** Length reported by the browser; may be 0 or Infinity for some files. */
  mediaDuration: number;
  volume: number;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
}

export function EntryItem({
  entry,
  journalTitle,
  playback,
  onToggle,
  onUpdated,
}: {
  entry: Entry;
  journalTitle: string;
  /** Present only while this entry is the one loaded in the player. */
  playback: Playback | null;
  onToggle: () => void;
  onUpdated: (entry: Entry) => void;
}) {
  const [transcribing, setTranscribing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);

  const recordedAt = formatEntryTime(entry.createdAt);
  const playing = playback?.playing ?? false;
  const length =
    playback && Number.isFinite(playback.mediaDuration) && playback.mediaDuration > 0
      ? playback.mediaDuration
      : (entry.duration ?? 0);

  const transcribe = async () => {
    setTranscribing(true);
    try {
      const updated = await api<Entry>("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId: entry.id }),
      });
      onUpdated(updated);
      setOpen(true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setTranscribing(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(entry.transcript ?? "");
      toast.success("Transcript copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.");
    }
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const response = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: entry.transcript,
          title: journalTitle,
          subtitle: recordedAt,
        }),
      });
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${journalTitle} ${entry.createdAt.slice(0, 10)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("The PDF couldn't be made. Try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${playing ? "Pause" : "Play"} recording from ${recordedAt}`}
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-sheet outline-none hover:bg-ink/90 focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-sheet"
        >
          {playing ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="ml-0.5 size-4 fill-current" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{recordedAt}</p>
          <p className="tabular text-sm text-ink-soft">
            {entry.duration ? formatClock(entry.duration) : "Voice recording"}
          </p>
        </div>

        {entry.sentiment && <MoodTag sentiment={entry.sentiment} />}
      </div>

      {playback && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:pl-[60px]">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Back 10 seconds"
            onClick={() => playback.seek(Math.max(0, playback.currentTime - 10))}
          >
            <RotateCcw />
          </Button>
          <span className="tabular w-10 text-right text-[13px] text-ink-soft">
            {formatClock(playback.currentTime)}
          </span>
          <input
            type="range"
            aria-label="Position in recording"
            min={0}
            max={length || 1}
            step={0.1}
            value={Math.min(playback.currentTime, length || 1)}
            onChange={(event) => playback.seek(Number(event.target.value))}
            className="h-1.5 min-w-32 flex-1 cursor-pointer accent-ink"
          />
          <span className="tabular w-10 text-[13px] text-ink-soft">
            {formatClock(length)}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Forward 10 seconds"
            onClick={() => playback.seek(playback.currentTime + 10)}
          >
            <RotateCw />
          </Button>
          <label className="flex items-center gap-2 text-ink-soft">
            <Volume2 className="size-4" aria-hidden />
            <span className="sr-only">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={playback.volume}
              onChange={(event) => playback.setVolume(Number(event.target.value))}
              className="h-1.5 w-20 cursor-pointer accent-ink"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1 sm:pl-[60px]">
        {entry.transcript ? (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
            {open ? "Hide transcript" : "Read transcript"}
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={transcribe}
            disabled={transcribing}
          >
            {transcribing && <LoaderCircle className="animate-spin" />}
            {transcribing ? "Transcribing" : "Transcribe"}
          </Button>
        )}
        <Button variant="ghost" size="sm" asChild>
          <a href={entry.audioUrl} download target="_blank" rel="noreferrer">
            <Download />
            Download audio
          </a>
        </Button>
      </div>

      {open && entry.transcript && (
        <div className="mt-2 sm:pl-[60px]">
          <p className="ruled max-w-[62ch] whitespace-pre-wrap">
            {entry.transcript}
          </p>
          <div className="mt-3 flex flex-wrap gap-1">
            <Button variant="ghost" size="sm" className="-ml-3" onClick={copy}>
              <Copy />
              Copy
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={exportPdf}
              disabled={exporting}
            >
              {exporting ? <LoaderCircle className="animate-spin" /> : <FileDown />}
              Export PDF
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
