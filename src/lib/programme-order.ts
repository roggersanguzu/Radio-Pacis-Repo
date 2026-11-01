const featuredProgrammeOrder = [
  "Sunday Mass English",
  "Back In Time",
  "Home Beats",
  "Kura Kwaru",
] as const;

export function programmeKey(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function uniqueProgrammes<T extends { title: string }>(items: T[]) {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = programmeKey(item.title);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const featuredRanks = new Map(
  featuredProgrammeOrder.map((title, index) => [programmeKey(title), index]),
);

export function orderProgrammes<T extends { title: string }>(items: T[]) {
  return items
    .map((item, originalIndex) => ({ item, originalIndex }))
    .sort((left, right) => {
      const leftRank = featuredRanks.get(programmeKey(left.item.title));
      const rightRank = featuredRanks.get(programmeKey(right.item.title));
      if (leftRank !== undefined || rightRank !== undefined)
        return (
          (leftRank ?? Number.MAX_SAFE_INTEGER) -
          (rightRank ?? Number.MAX_SAFE_INTEGER)
        );
      return left.originalIndex - right.originalIndex;
    })
    .map(({ item }) => item);
}
