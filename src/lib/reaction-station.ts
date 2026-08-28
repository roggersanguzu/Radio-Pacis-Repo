export const supportedFrequencies = ["90.9 FM", "94.5 FM", "101.4 FM", "104.8 FM"] as const;

export function normalizeReactionStation(value: unknown) {
  const candidate = String(value || "").trim().toUpperCase();
  return supportedFrequencies.find(frequency => candidate.includes(frequency)) || "";
}
