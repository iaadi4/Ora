"use client";

import { useCallback, useEffect, useState } from "react";

import { api, errorMessage } from "@/lib/fetcher";
import type { JournalSummary } from "@/lib/types";

type State =
  | { status: "loading"; journals: JournalSummary[]; error: "" }
  | { status: "ready"; journals: JournalSummary[]; error: "" }
  | { status: "error"; journals: JournalSummary[]; error: string };

/** Loads the signed-in user's journals. `top` limits it to the three busiest. */
export function useJournals({ top = false }: { top?: boolean } = {}) {
  const [state, setState] = useState<State>({
    status: "loading",
    journals: [],
    error: "",
  });

  // Bumping `version` re-runs the fetch.
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    api<JournalSummary[]>(top ? "/api/journals?top=true" : "/api/journals")
      .then((journals) => {
        if (!cancelled) setState({ status: "ready", journals, error: "" });
      })
      .catch((error) => {
        if (cancelled) return;
        setState((previous) => ({
          status: "error",
          journals: previous.journals,
          error: errorMessage(error),
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [top, version]);

  return { ...state, reload };
}
