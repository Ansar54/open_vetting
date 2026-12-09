export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const difficultyLabel = { junior: "Junior", mid: "Mid-level", senior: "Senior" } as const;
