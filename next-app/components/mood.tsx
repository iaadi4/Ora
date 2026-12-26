import { MOODS, moodOf } from "@/lib/moods";
import type { MoodPoint, Sentiment } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A recording's mood: coloured dot, name and how confident the model was. */
export function MoodTag({
  sentiment,
  className,
}: {
  sentiment: Sentiment;
  className?: string;
}) {
  const mood = moodOf(sentiment.label);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-2.5 py-0.5 text-[13px] font-medium",
        className
      )}
    >
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={{ background: mood?.color ?? "var(--mood-none)" }}
      />
      {mood?.name ?? sentiment.label}
      {Number.isFinite(sentiment.score) && (
        <span className="tabular font-normal text-ink-soft">
          {Math.round(sentiment.score * 100)}%
        </span>
      )}
    </span>
  );
}

function describe(moods: MoodPoint[]) {
  if (moods.length === 0) return "No recordings yet";
  const counts = new Map<string, number>();
  for (const point of moods) {
    const name = moodOf(point.label)?.name.toLowerCase() ?? "not transcribed";
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const parts = [...counts].map(([name, count]) => `${count} ${name}`);
  return `${moods.length} ${moods.length === 1 ? "recording" : "recordings"}: ${parts.join(", ")}`;
}

/**
 * A journal at a glance: one bar per recording, oldest to newest.
 * Height is the recording's length and colour is its mood.
 */
export function MoodStrip({
  moods,
  max = 48,
  animate = false,
  wide = false,
  className,
}: {
  moods: MoodPoint[];
  max?: number;
  animate?: boolean;
  /** Thicker bars, for when the strip is the main thing on show. */
  wide?: boolean;
  className?: string;
}) {
  const shown = moods.slice(-max);
  const longest = Math.max(1, ...shown.map((point) => point.duration ?? 0));

  return (
    <div
      role="img"
      aria-label={describe(moods)}
      className={cn(
        "flex h-10 items-end border-b border-line",
        wide ? "gap-1" : "gap-[3px]",
        className
      )}
    >
      {shown.map((point, index) => {
        const height = point.duration
          ? 24 + 76 * Math.sqrt(point.duration / longest)
          : 45;
        return (
          <span
            key={index}
            className={cn(
              "origin-bottom rounded-t-[2px]",
              wide ? "w-[7px]" : "w-[5px]",
              animate && "animate-bar-in"
            )}
            style={{
              height: `${height}%`,
              background: moodOf(point.label)?.color ?? "var(--mood-none)",
              animationDelay: animate ? `${300 + index * 28}ms` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

/** Key for the strip's colours. */
export function MoodLegend({ className }: { className?: string }) {
  return (
    <ul
      className={cn(
        "flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft",
        className
      )}
    >
      {Object.values(MOODS).map((mood) => (
        <li key={mood.name} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-2 rounded-full"
            style={{ background: mood.color }}
          />
          {mood.name}
        </li>
      ))}
    </ul>
  );
}
