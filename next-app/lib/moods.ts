export const MOODS = {
  joy: { name: "Joy", color: "var(--mood-joy)" },
  sadness: { name: "Sadness", color: "var(--mood-sadness)" },
  anger: { name: "Anger", color: "var(--mood-anger)" },
  fear: { name: "Fear", color: "var(--mood-fear)" },
  surprise: { name: "Surprise", color: "var(--mood-surprise)" },
  disgust: { name: "Disgust", color: "var(--mood-disgust)" },
  neutral: { name: "Neutral", color: "var(--mood-neutral)" },
} as const;

export type MoodKey = keyof typeof MOODS;

export function moodOf(label: string | null | undefined) {
  const key = label?.toLowerCase();
  return key && key in MOODS ? MOODS[key as MoodKey] : null;
}
