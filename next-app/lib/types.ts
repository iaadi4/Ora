export interface Sentiment {
  label: string;
  score: number;
}

/** One recording as it appears on a journal's mood strip. */
export interface MoodPoint {
  label: string | null;
  duration: number | null;
}

export interface JournalSummary {
  id: string;
  title: string;
  content: string | null;
  createdAt: string;
  updatedAt: string;
  entryCount: number;
  moods: MoodPoint[];
  lastEntryAt: string | null;
}

export interface Entry {
  id: string;
  createdAt: string;
  audioUrl: string;
  transcript: string | null;
  sentiment: Sentiment | null;
  duration: number | null;
  language: string | null;
}

export interface JournalDetail {
  id: string;
  title: string;
  content: string | null;
  createdAt: string;
  updatedAt: string;
  entries: Entry[];
}
