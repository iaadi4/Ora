import Link from "next/link";

import { Logo } from "@/components/logo";
import { MoodLegend, MoodStrip, MoodTag } from "@/components/mood";
import { Button } from "@/components/ui/button";
import type { MoodPoint } from "@/lib/types";

// An illustrative month of recordings for the sample page in the hero.
const sampleMonth: MoodPoint[] = [
  ["neutral", 65],
  ["joy", 140],
  ["joy", 95],
  ["sadness", 210],
  ["neutral", 50],
  ["fear", 120],
  ["joy", 180],
  ["surprise", 75],
  ["neutral", 110],
  ["joy", 230],
  ["sadness", 160],
  ["anger", 90],
  ["neutral", 70],
  ["joy", 125],
  ["joy", 200],
  ["surprise", 60],
  ["neutral", 145],
  ["sadness", 100],
  ["joy", 170],
  ["fear", 85],
  ["neutral", 55],
  ["disgust", 80],
  ["joy", 190],
  ["neutral", 105],
  ["sadness", 130],
  ["joy", 215],
  ["surprise", 95],
  ["joy", 151],
].map(([label, duration]) => ({
  label: label as string,
  duration: duration as number,
}));

const features = [
  {
    title: "Record or upload",
    body: "Talk into your microphone, or add a voice memo you already have.",
  },
  {
    title: "Written down for you",
    body: "Each recording is transcribed, so you can read it, copy it or export it as a PDF.",
  },
  {
    title: "A mood on every entry",
    body: "Ora reads the transcript and tags how it sounds, so a journal shows how a month went at a glance.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-clip px-5">
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-1">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Start a journal</Link>
          </Button>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl">
        <section className="pb-20 pt-12 sm:pt-20">
          {/* Two voices: the spoken line in the sans, the written one in the serif. */}
          <h1 className="text-[clamp(2.25rem,9vw,5.5rem)] leading-none tracking-tight">
            <span className="block font-semibold">Say it out loud.</span>
            <span className="mt-1 block font-serif italic">
              Read it back later.
            </span>
          </h1>

          <div className="mt-12 grid items-start gap-x-14 gap-y-14 lg:grid-cols-[1fr_1.1fr]">
            <div className="lg:pt-6">
              <p className="max-w-[44ch] text-lg text-ink-soft">
                Ora is a voice journal. Record a thought, get it written down
                for you, and see how you were feeling when you said it.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Button size="lg" asChild>
                  <Link href="/signup">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full bg-rec"
                    />
                    Start a journal
                  </Link>
                </Button>
                <Link
                  href="/login"
                  className="rounded text-sm underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-2 focus-visible:ring-ink"
                >
                  I already have an account
                </Link>
              </div>
            </div>

            <figure className="lg:rotate-[1.2deg]">
              <div className="rounded-sheet bg-sheet p-6 shadow-sheet sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">Tue 14 Oct, 9:42 pm</p>
                    <p className="tabular text-sm text-ink-soft">2:31</p>
                  </div>
                  <MoodTag sentiment={{ label: "joy", score: 0.92 }} />
                </div>
                <p className="ruled mt-5">
                  Walked home the long way tonight. I keep thinking about what
                  Maya said at lunch, that I already know what I want and
                  I&apos;m just waiting for permission. She might be right.
                </p>
                <MoodStrip
                  moods={sampleMonth}
                  animate
                  wide
                  className="mt-8 h-14"
                />
                <MoodLegend className="mt-3" />
              </div>
              <figcaption className="mt-3 text-[13px] text-ink-soft">
                An example entry, with the month it belongs to underneath. Each
                bar is one recording: taller is longer, and the colour is its
                mood.
              </figcaption>
            </figure>
          </div>
        </section>

        <section
          aria-label="What Ora does"
          className="grid gap-x-10 gap-y-8 border-t border-line py-14 sm:grid-cols-3"
        >
          {features.map((feature) => (
            <div key={feature.title}>
              <h2 className="text-lg font-semibold tracking-tight">
                {feature.title}
              </h2>
              <p className="mt-2 text-ink-soft">{feature.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto max-w-5xl border-t border-line py-8 text-sm text-ink-soft">
        Ora, a voice journal.
      </footer>
    </div>
  );
}
