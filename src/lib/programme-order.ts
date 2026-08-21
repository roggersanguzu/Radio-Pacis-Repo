const featuredProgrammeOrder = [
  "Sunday Mass English",
  "Back In Time",
  "Home Beats",
  "Kura Kwaru",
] as const;

function programmeKey(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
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
