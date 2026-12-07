/**
 * Activity formatter — turns a raw Activity row into a structured sentence.
 *
 * Rules:
 * - Entity names are stored as snapshots so deleted items still render.
 * - Raw enum values (IN_PROGRESS etc.) are always translated via STATUS_LABEL.
 * - Unknown actions fall back to a safe generic form, never throw.
 */

import { STATUS_LABEL } from "@/lib/labels";

export interface FormattedActivity {
  /** Actor's display name */
  actor: string;
  /** Verb phrase, e.g. "created project" */
  verb: string;
  /** Entity being acted on */
  entityName: string;
  /** Optional detail appended after the entity, e.g. "from In progress to Done" */
  detail: string | null;
}

/** Translate a raw status enum → readable label, or return as-is if unknown. */
function statusLabel(raw: string): string {
  return STATUS_LABEL[raw] ?? raw;
}

/** Replace raw enum strings embedded in legacy action strings. */
function cleanAction(action: string): string {
  return action.replace(/\b(TODO|IN_PROGRESS|IN_REVIEW|DONE)\b/g, (m) => statusLabel(m));
}

export function formatActivity(a: {
  action: string;
  entityName: string;
  actor: { name: string };
  metadata?: unknown;
}): FormattedActivity {
  const actor = a.actor.name;
  const rawAction = a.action.trim().toLowerCase();
  const entityName = a.entityName;
  const meta = (a.metadata ?? {}) as Record<string, string>;

  // ── Task status moves ─────────────────────────────────────────────────
  const moveMatch = rawAction.match(/^moved task from (.+) to (.+)$/);
  if (moveMatch) {
    const from = statusLabel(moveMatch[1].toUpperCase().replace(/ /g, "_"));
    const to   = statusLabel(moveMatch[2].toUpperCase().replace(/ /g, "_"));
    return { actor, verb: "moved", entityName, detail: `from ${from} to ${to}` };
  }

  // ── Specific verbs ───────────────────────────────────────────────────
  if (rawAction.startsWith("created task"))       return { actor, verb: "created task",       entityName, detail: null };
  if (rawAction.startsWith("updated task"))       return { actor, verb: "updated task",       entityName, detail: null };
  if (rawAction.startsWith("deleted task"))       return { actor, verb: "deleted task",       entityName, detail: null };
  if (rawAction.startsWith("assigned task"))      return { actor, verb: "assigned",           entityName, detail: null };
  if (rawAction.startsWith("created project"))    return { actor, verb: "created project",    entityName, detail: null };
  if (rawAction.startsWith("updated project"))    return { actor, verb: "updated project",    entityName, detail: null };
  if (rawAction.startsWith("deleted project"))    return { actor, verb: "deleted project",    entityName, detail: null };
  if (rawAction.startsWith("created workspace"))  return { actor, verb: "created workspace",  entityName, detail: null };
  if (rawAction.startsWith("updated workspace"))  return { actor, verb: "updated workspace",  entityName, detail: null };
  if (rawAction.startsWith("added comment"))      return { actor, verb: "commented on task",  entityName, detail: null };
  if (rawAction.startsWith("invited member"))     return { actor, verb: "invited",            entityName, detail: "to the workspace" };
  if (rawAction.startsWith("removed member"))     return { actor, verb: "removed",            entityName, detail: "from the workspace" };
  if (rawAction.startsWith("joined workspace"))   return { actor, verb: "joined workspace",   entityName, detail: null };
  if (rawAction.startsWith("changed role"))       return {
    actor,
    verb: "changed role to",
    entityName,
    detail: meta.role ? `(${meta.role.toLowerCase()})` : null,
  };

  // ── Fallback: clean up enum strings and render as-is ─────────────────
  return {
    actor,
    verb: cleanAction(a.action),
    entityName,
    detail: null,
  };
}
