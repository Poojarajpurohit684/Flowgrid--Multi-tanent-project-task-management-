/**
 * Single source of truth for enum → human label mappings.
 * Import everywhere: badges, charts, activity formatter, filters.
 */

export const STATUS_LABEL: Record<string, string> = {
  TODO:        "To do",
  IN_PROGRESS: "In progress",
  IN_REVIEW:   "In review",
  DONE:        "Done",
};

export const PRIORITY_LABEL: Record<string, string> = {
  LOW:    "Low",
  MEDIUM: "Medium",
  HIGH:   "High",
  URGENT: "Urgent",
};

export const PROJECT_STATUS_LABEL: Record<string, string> = {
  ACTIVE:    "Active",
  COMPLETED: "Completed",
  ARCHIVED:  "Archived",
};

export const ROLE_LABEL: Record<string, string> = {
  OWNER:  "Owner",
  ADMIN:  "Admin",
  MEMBER: "Member",
};

/** Semantic color tokens — one meaning per color. */
export const STATUS_COLOR: Record<string, string> = {
  TODO:        "var(--status-todo)",
  IN_PROGRESS: "var(--status-in-progress)",
  IN_REVIEW:   "var(--status-in-review)",
  DONE:        "var(--status-done)",
};

/** Priority uses a single-hue warm ramp, never overlapping with status colors. */
export const PRIORITY_COLOR: Record<string, string> = {
  LOW:    "var(--status-todo)",
  MEDIUM: "var(--status-in-progress)",
  HIGH:   "var(--status-in-review)",
  URGENT: "var(--status-urgent)",
};
