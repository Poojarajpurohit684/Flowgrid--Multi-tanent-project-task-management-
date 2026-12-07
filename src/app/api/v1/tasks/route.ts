import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceBySlug } from "@/lib/auth/guards";
import { getWorkspaceTasks, countWorkspaceTasks } from "@/data/task.data";
import { taskFilterSchema } from "@/lib/validations";

/**
 * GET /api/v1/tasks?slug=<workspace-slug>&cursor=...&status=...&q=...
 * Cursor-paginated, workspace-scoped task feed. The slug is resolved
 * server-side and every membership check happens here.
 */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const slug = sp.get("slug");
    if (!slug) return NextResponse.json({ error: "Missing slug" }, { status: 400 });

    const rawLimit = sp.get("limit");
    const limit = rawLimit === null ? 12 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return NextResponse.json({ error: "Invalid limit; expected an integer from 1 to 100" }, { status: 400 });
    }

    const parsed = taskFilterSchema.safeParse({
      q: sp.get("q") || undefined,
      status: sp.get("status") || undefined,
      priority: sp.get("priority") || undefined,
      assignee: sp.get("assignee") || undefined,
      projectId: sp.get("projectId") || undefined,
      overdue: sp.get("overdue") || undefined,
      sort: sp.get("sort") || undefined,
      cursor: sp.get("cursor") || undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid filters" }, { status: 400 });
    }

    const { workspace, user } = await requireWorkspaceBySlug(slug);
    const page = await getWorkspaceTasks(workspace.id, user.id, parsed.data, limit);
    const total = await countWorkspaceTasks(workspace.id, parsed.data, user.id);
    return NextResponse.json({ ...page, total });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    const status = (err as { status?: number }).status ?? 500;
    return NextResponse.json({ error: message }, { status });
  }
}
