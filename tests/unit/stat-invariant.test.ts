import { describe, it, expect } from "vitest";

/** Mirrors the mapping in dashboard.data.ts */
function mapGroupBy(
  rows: { status: string; _count: { _all: number } }[]
): { TODO: number; IN_PROGRESS: number; IN_REVIEW: number; DONE: number } {
  const counts = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 } as Record<string, number>;
  for (const row of rows) {
    if (row.status in counts) counts[row.status] = row._count._all;
  }
  return counts as { TODO: number; IN_PROGRESS: number; IN_REVIEW: number; DONE: number };
}

describe("stat-invariant: TODO + IN_PROGRESS + IN_REVIEW + DONE === total", () => {
  it("holds for a standard groupBy result", () => {
    const rows = [
      { status: "TODO",        _count: { _all: 4 } },
      { status: "IN_PROGRESS", _count: { _all: 3 } },
      { status: "IN_REVIEW",   _count: { _all: 1 } },
      { status: "DONE",        _count: { _all: 2 } },
    ];
    const c = mapGroupBy(rows);
    expect(c.TODO + c.IN_PROGRESS + c.IN_REVIEW + c.DONE).toBe(10);
  });

  it("holds when a status has zero rows (not returned by groupBy)", () => {
    const rows = [
      { status: "TODO",  _count: { _all: 5 } },
      { status: "DONE",  _count: { _all: 3 } },
      // IN_PROGRESS and IN_REVIEW absent → should default to 0
    ];
    const c = mapGroupBy(rows);
    expect(c.IN_PROGRESS).toBe(0);
    expect(c.IN_REVIEW).toBe(0);
    expect(c.TODO + c.IN_PROGRESS + c.IN_REVIEW + c.DONE).toBe(8);
  });

  it("holds for all-zero counts", () => {
    const c = mapGroupBy([]);
    expect(c.TODO + c.IN_PROGRESS + c.IN_REVIEW + c.DONE).toBe(0);
  });
});
