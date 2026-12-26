"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle, Mic, Square, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogError } from "@/components/ui/dialog";
import { api, errorMessage } from "@/lib/fetcher";
import { formatBytes, formatClock } from "@/lib/format";
import type { Entry } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Audio that is ready to be saved as an entry. */
interface Take {
  file: File;
  url: string;
  seconds: number | null;
}

type Mode = "record" | "upload";

export function AddEntryDialog({
  open,
  onClose,
  journalId,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  journalId: string;
  onAdded: (entry: Entry) => void;
}) {
  const [saving, setSaving] = useState(false);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!saving}
      title="Add an entry"
      className="max-w-lg"
    >
      <AddEntry
        journalId={journalId}
        onCancel={onClose}
        onAdded={onAdded}
        saving={saving}
        setSaving={setSaving}
      />
    </Dialog>
  );
}

function AddEntry({
  journalId,
  onCancel,
  onAdded,
  saving,
  setSaving,
}: {
  journalId: string;
  onCancel: () => void;
  onAdded: (entry: Entry) => void;
  saving: boolean;
  setSaving: (saving: boolean) => void;
}) {
  const [mode, setMode] = useState<Mode>("record");
  const [take, setTake] = useState<Take | null>(null);
  const [error, setError] = useState("");

  // Free the preview URL when the take is replaced or the dialog closes.
  useEffect(() => {
    if (!take) return;
    return () => URL.revokeObjectURL(take.url);
  }, [take]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setTake(null);
    setError("");
  };

  const save = async () => {
    if (!take || saving) return;
    setSaving(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", take.file);
      form.append("journalId", journalId);
      if (take.seconds) form.append("duration", String(take.seconds));
      onAdded(await api<Entry>("/api/records", { method: "POST", body: form }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="How to add audio"
        className="grid grid-cols-2 gap-1 rounded-control bg-wash p-1"
      >
        {(
          [
            { id: "record", label: "Record", icon: Mic },
            { id: "upload", label: "Upload a file", icon: Upload },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            disabled={saving}
            onClick={() => switchMode(tab.id)}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ink",
              mode === tab.id
                ? "bg-sheet text-ink shadow-sm"
                : "text-ink-soft hover:text-ink"
            )}
          >
            <tab.icon className="size-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {mode === "record" ? (
        <Recorder take={take} onTake={setTake} disabled={saving} />
      ) : (
        <FilePicker take={take} onTake={setTake} disabled={saving} />
      )}

      <DialogError>{error}</DialogError>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={save} disabled={!take || saving}>
          {saving && <LoaderCircle className="animate-spin" />}
          {saving ? "Saving" : "Save entry"}
        </Button>
      </div>
    </div>
  );
}

const LEVEL_COUNT = 56;
const RECORDING_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

function extensionFor(mimeType: string) {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}

function Recorder({
  take,
  onTake,
  disabled,
}: {
  take: Take | null;
  onTake: (take: Take | null) => void;
  disabled: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const [error, setError] = useState("");

  const session = useRef<{
    recorder: MediaRecorder;
    stream: MediaStream;
    context: AudioContext;
    frame: number;
    discard: boolean;
  } | null>(null);

  const release = useCallback(() => {
    const current = session.current;
    if (!current) return;
    cancelAnimationFrame(current.frame);
    current.stream.getTracks().forEach((track) => track.stop());
    current.context.close().catch(() => {});
    session.current = null;
  }, []);

  // Closing the dialog mid-recording stops the mic and throws the audio away.
  useEffect(
    () => () => {
      const current = session.current;
      if (!current) return;
      current.discard = true;
      if (current.recorder.state !== "inactive") current.recorder.stop();
      release();
    },
    [release]
  );

  const start = async () => {
    setError("");
    onTake(null);

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError(
        "This browser can't record here. Open the app over https, or upload a file instead."
      );
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setError(
        name === "NotAllowedError"
          ? "Microphone access is blocked. Allow it in your browser's site settings, then try again."
          : name === "NotFoundError"
            ? "No microphone was found. Plug one in, or upload a file instead."
            : "The microphone couldn't be started. Try again."
      );
      return;
    }

    const mimeType = RECORDING_TYPES.find((type) =>
      MediaRecorder.isTypeSupported(type)
    );
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);

    const chunks: Blob[] = [];
    const startedAt = performance.now();
    const current = { recorder, stream, context, frame: 0, discard: false };
    session.current = current;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      const seconds = (performance.now() - startedAt) / 1000;
      setRecording(false);
      if (current.discard) return;
      release();
      const type = recorder.mimeType || mimeType || "audio/webm";
      const blob = new Blob(chunks, { type });
      if (blob.size === 0) {
        setError("Nothing was recorded. Try again.");
        return;
      }
      const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
      const file = new File([blob], `recording-${stamp}.${extensionFor(type)}`, {
        type: type.split(";")[0],
      });
      onTake({ file, url: URL.createObjectURL(blob), seconds });
    };

    // Sample the mic about 14 times a second and keep a rolling window of
    // loudness, which is what the bars draw.
    const samples = new Uint8Array(analyser.fftSize);
    let lastSample = 0;
    const tick = (now: number) => {
      if (now - lastSample > 70) {
        lastSample = now;
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          const centred = (sample - 128) / 128;
          sum += centred * centred;
        }
        const level = Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
        setLevels((previous) => [...previous.slice(-(LEVEL_COUNT - 1)), level]);
        setElapsed((now - startedAt) / 1000);
      }
      current.frame = requestAnimationFrame(tick);
    };
    current.frame = requestAnimationFrame(tick);

    setLevels([]);
    setElapsed(0);
    setRecording(true);
    recorder.start();
  };

  const stop = () => {
    const current = session.current;
    if (current && current.recorder.state !== "inactive") {
      current.recorder.stop();
    }
  };

  if (take) {
    return (
      <div className="space-y-3 rounded-sheet border border-line p-4">
        <p className="text-sm">
          Recorded{" "}
          <span className="tabular font-medium">{formatClock(take.seconds)}</span>.
          Listen back before saving.
        </p>
        <audio controls src={take.url} className="h-10 w-full" />
        <Button variant="outline" size="sm" onClick={start} disabled={disabled}>
          <Mic />
          Record again
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-sheet bg-ink px-5 py-6 text-sheet">
      <div
        aria-hidden
        className="flex h-16 items-center justify-center gap-[3px]"
      >
        {Array.from({ length: LEVEL_COUNT }, (_, index) => {
          const level = levels[index - (LEVEL_COUNT - levels.length)] ?? 0;
          return (
            <span
              key={index}
              className={cn(
                "w-[3px] rounded-full",
                recording ? "bg-sheet" : "bg-sheet/25"
              )}
              style={{ height: `${Math.max(6, level * 100)}%` }}
            />
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button
          type="button"
          onClick={recording ? stop : start}
          disabled={disabled}
          aria-label={recording ? "Stop recording" : "Start recording"}
          className="inline-flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rec text-white outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-sheet focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:opacity-50"
        >
          {recording ? (
            <Square className="size-5 fill-current" />
          ) : (
            <Mic className="size-6" />
          )}
        </button>
        <div aria-live="polite">
          <p className="tabular text-2xl font-semibold leading-none">
            {formatClock(elapsed)}
          </p>
          <p className="mt-1.5 text-sm text-sheet/70">
            {recording
              ? "Recording. Press stop when you're done."
              : "Press the button and start talking."}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#ffb4a8]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Reads a file's length from its metadata. Resolves null if it can't. */
function readDuration(url: string) {
  return new Promise<number | null>((resolve) => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () =>
      resolve(Number.isFinite(audio.duration) ? audio.duration : null);
    audio.onerror = () => resolve(null);
    audio.src = url;
  });
}

function FilePicker({
  take,
  onTake,
  disabled,
}: {
  take: Take | null;
  onTake: (take: Take | null) => void;
  disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const choose = async (file: File | undefined) => {
    if (!file) return;
    if (
      !file.type.startsWith("audio/") &&
      !/\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|mp4)$/i.test(file.name)
    ) {
      setError("That file isn't audio. Use MP3, WAV, M4A or similar.");
      return;
    }
    setError("");
    const url = URL.createObjectURL(file);
    onTake({ file, url, seconds: await readDuration(url) });
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) choose(event.dataTransfer.files[0]);
        }}
        className={cn(
          "rounded-sheet border-2 border-dashed px-5 py-8 text-center transition-colors",
          dragging ? "border-ink bg-wash" : "border-line-strong"
        )}
      >
        <input
          ref={input}
          type="file"
          accept="audio/*"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {take ? (
          <>
            <p className="truncate font-medium">{take.file.name}</p>
            <p className="tabular mt-1 text-sm text-ink-soft">
              {formatBytes(take.file.size)}
              {take.seconds ? `, ${formatClock(take.seconds)} long` : ""}
            </p>
          </>
        ) : (
          <>
            <p className="font-medium">Drop an audio file here</p>
            <p className="mt-1 text-sm text-ink-soft">
              MP3, WAV, M4A and most other formats, up to 50 MB.
            </p>
          </>
        )}
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => input.current?.click()}
          disabled={disabled}
        >
          {take ? "Choose a different file" : "Choose a file"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-rec">
          {error}
        </p>
      )}
    </div>
  );
}
