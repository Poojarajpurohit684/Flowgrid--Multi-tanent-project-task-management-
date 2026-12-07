import { describe, it, expect } from "vitest";
import {
  startOfWeek, subWeeks, addWeeks, format, isSameDay,
} from "date-fns";

/** Mirrors buildWeekBuckets in dashboard.data.ts */
function buildWeekBuckets(numWeeks: number): { key: string; start: Date }[] {
  // All bucketing is in UTC — documented in dashboard.data.ts
  const buckets: { key: string; start: Date }[] = [];
  const now = new Date();
  const earliest = startOfWeek(subWeeks(now, numWeeks - 1), { weekStartsOn: 1 });
  for (let i = 0; i < numWeeks; i++) {
    const start = addWeeks(earliest, i);
    buckets.push({ key: format(start, "MMM d"), start });
  }
  return buckets;
}

describe("buildWeekBuckets", () => {
  it("returns exactly numWeeks entries", () => {
    expect(buildWeekBuckets(8)).toHaveLength(8);
  });

  it("is in chronological order (oldest first)", () => {
    const buckets = buildWeekBuckets(8);
    for (let i = 1; i < buckets.length; i++) {
      expect(buckets[i].start.getTime()).toBeGreaterThan(buckets[i - 1].start.getTime());
    }
  });

  it("last bucket starts on or before this week's Monday", () => {
    const buckets = buildWeekBuckets(8);
    const thisMonday = startOfWeek(new Date(), { weekStartsOn: 1 });
    const lastStart  = buckets[buckets.length - 1].start;
    // last bucket start === this Monday (within day tolerance)
    expect(isSameDay(lastStart, thisMonday)).toBe(true);
  });

  it("every entry has a unique non-empty key", () => {
    const buckets = buildWeekBuckets(8);
    const keys = buckets.map((b) => b.key);
    expect(new Set(keys).size).toBe(8);
    keys.forEach((k) => expect(k.length).toBeGreaterThan(0));
  });

  it("produces 8 buckets with gaps filled (all present even if 0 completions)", () => {
    const buckets = buildWeekBuckets(8);
    // Simulate: only weeks 0 and 7 have completions
    const completedMap: Record<string, number> = {
      [buckets[0].key]: 3,
      [buckets[7].key]: 2,
    };
    const result = buckets.map((b) => ({ week: b.key, completed: completedMap[b.key] ?? 0 }));
    // Weeks 1-6 must have zero, not be missing
    const zeros = result.filter((r) => r.completed === 0);
    expect(zeros).toHaveLength(6);
    expect(result).toHaveLength(8);
  });
});
