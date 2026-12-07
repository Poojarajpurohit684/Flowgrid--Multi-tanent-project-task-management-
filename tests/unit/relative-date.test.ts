import { describe, it, expect } from "vitest";
import { addDays, subDays, startOfToday } from "date-fns";

/** Mirrors relativeDueDate in lib/utils.ts */
function relativeDueDate(date: Date | string | null, status: string): string {
  if (!date) return "";
  if (status === "DONE") return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const today = startOfToday();
  const diff = Math.round((d.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return diff === -1 ? "1 day overdue" : `${Math.abs(diff)} days overdue`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Tomorrow";
  return `In ${diff} days`;
}

describe("relativeDueDate", () => {
  const today = startOfToday();

  it("returns 'Due today' for today", () => {
    expect(relativeDueDate(today, "TODO")).toBe("Due today");
  });
  it("returns 'Tomorrow' for +1 day", () => {
    expect(relativeDueDate(addDays(today, 1), "IN_PROGRESS")).toBe("Tomorrow");
  });
  it("returns 'In N days' for future dates", () => {
    expect(relativeDueDate(addDays(today, 5), "TODO")).toBe("In 5 days");
  });
  it("returns '1 day overdue' for yesterday", () => {
    expect(relativeDueDate(subDays(today, 1), "TODO")).toBe("1 day overdue");
  });
  it("returns 'N days overdue' for past dates", () => {
    expect(relativeDueDate(subDays(today, 3), "IN_REVIEW")).toBe("3 days overdue");
  });
  it("returns empty string for DONE tasks regardless of date", () => {
    expect(relativeDueDate(subDays(today, 10), "DONE")).toBe("");
  });
  it("returns empty string for null date", () => {
    expect(relativeDueDate(null, "TODO")).toBe("");
  });
});
