import { describe, it, expect } from "vitest";
import { formatActivity } from "@/lib/utils/activity";

const actor = { name: "Alice Owner" };

describe("formatActivity", () => {
  it("formats a status move with readable labels", () => {
    const r = formatActivity({ action: "moved task from IN_PROGRESS to DONE", entityName: "Fix login bug", actor, metadata: {} });
    expect(r.actor).toBe("Alice Owner");
    expect(r.verb).toBe("moved");
    expect(r.entityName).toBe("Fix login bug");
    expect(r.detail).toBe("from In progress to Done");
    // No raw enum strings in any output
    expect(r.detail).not.toMatch(/IN_PROGRESS|TODO|IN_REVIEW/);
  });

  it("formats a task-status move from TODO", () => {
    const r = formatActivity({ action: "moved task from TODO to IN_REVIEW", entityName: "Setup CI", actor });
    expect(r.detail).toBe("from To do to In review");
  });

  it("formats assignment", () => {
    const r = formatActivity({ action: "assigned task", entityName: "Build auth", actor });
    expect(r.verb).toBe("assigned");
    expect(r.detail).toBeNull();
  });

  it("formats member invitation", () => {
    const r = formatActivity({ action: "invited member", entityName: "bob@workflow.demo", actor });
    expect(r.verb).toBe("invited");
    expect(r.detail).toBe("to the workspace");
  });

  it("formats unknown action safely without throwing", () => {
    expect(() => formatActivity({ action: "did something new", entityName: "Foo", actor })).not.toThrow();
    const r = formatActivity({ action: "did something new", entityName: "Foo", actor });
    expect(r.actor).toBe("Alice Owner");
    expect(r.entityName).toBe("Foo");
  });

  it("cleans raw enum strings from unknown legacy actions", () => {
    const r = formatActivity({ action: "changed status to IN_PROGRESS", entityName: "Task", actor });
    expect(r.verb).not.toMatch(/IN_PROGRESS/);
    expect(r.verb).toMatch(/In progress/);
  });
});
