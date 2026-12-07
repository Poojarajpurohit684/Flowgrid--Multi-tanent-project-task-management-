/**
 * Flowgrid seed — DEMO DATA ONLY
 * Run: npm run db:seed
 *
 * Demo credentials (local dev only, never expose in production):
 *   owner@demo.com / Demo@12345
 *   admin@demo.com / Demo@12345
 *   member@demo.com / Demo@12345
 *
 * The password is taken from SEED_DEMO_PASSWORD (default "Demo@12345").
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? "Demo@12345";
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL must be set before seeding.");

const databaseHost = new URL(databaseUrl).hostname.replace(/^\[|\]$/g, "");
const isLocalDatabase = ["localhost", "127.0.0.1", "::1", "host.docker.internal"].includes(databaseHost);
const isProductionDatabase = process.env.NODE_ENV === "production" || !isLocalDatabase;
if (isProductionDatabase && process.env.ALLOW_PRODUCTION_SEED !== "true") {
  throw new Error("Refusing to seed a production or remote database. Set ALLOW_PRODUCTION_SEED=true for this one-time run.");
}
if (isProductionDatabase && (PASSWORD === "Demo@12345" || PASSWORD.length < 16)) {
  throw new Error("Set SEED_DEMO_PASSWORD to a unique password of at least 16 characters before seeding a production or remote database.");
}

const prisma = new PrismaClient();
const HASH = await bcrypt.hash(PASSWORD, 12);

// ─── Users ───────────────────────────────────────────────────────────────

const users = await prisma.$transaction([
  prisma.user.upsert({
    where: { email: "owner@demo.com" },
    update: { name: "Alice Owner", passwordHash: HASH },
    create: { name: "Alice Owner", email: "owner@demo.com", passwordHash: HASH },
  }),
  prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: { name: "Bob Admin", passwordHash: HASH },
    create: { name: "Bob Admin", email: "admin@demo.com", passwordHash: HASH },
  }),
  prisma.user.upsert({
    where: { email: "member@demo.com" },
    update: { name: "Carol Member", passwordHash: HASH },
    create: { name: "Carol Member", email: "member@demo.com", passwordHash: HASH },
  }),
]);

const [alice, bob, carol] = users;

// ─── Workspace Alpha ──────────────────────────────────────────────────────

let alpha = await prisma.workspace.findUnique({ where: { slug: "acme-corp" } });
if (!alpha) {
  alpha = await prisma.workspace.create({
    data: { name: "Acme Corp", slug: "acme-corp", ownerId: alice.id },
  });
}

await prisma.membership.upsert({
  where: { userId_workspaceId: { userId: alice.id, workspaceId: alpha.id } },
  update: {},
  create: { userId: alice.id, workspaceId: alpha.id, role: "OWNER" },
});
await prisma.membership.upsert({
  where: { userId_workspaceId: { userId: bob.id, workspaceId: alpha.id } },
  update: {},
  create: { userId: bob.id, workspaceId: alpha.id, role: "ADMIN" },
});
await prisma.membership.upsert({
  where: { userId_workspaceId: { userId: carol.id, workspaceId: alpha.id } },
  update: {},
  create: { userId: carol.id, workspaceId: alpha.id, role: "MEMBER" },
});

// ─── Workspace Beta ───────────────────────────────────────────────────────

let beta = await prisma.workspace.findUnique({ where: { slug: "beta-team" } });
if (!beta) {
  beta = await prisma.workspace.create({
    data: { name: "Beta Team", slug: "beta-team", ownerId: alice.id },
  });
}
await prisma.membership.upsert({
  where: { userId_workspaceId: { userId: alice.id, workspaceId: beta.id } },
  update: {},
  create: { userId: alice.id, workspaceId: beta.id, role: "OWNER" },
});

// ─── Projects ─────────────────────────────────────────────────────────────

async function upsertProject(name: string, workspaceId: string, createdById: string, description?: string) {
  const existing = await prisma.project.findFirst({ where: { name, workspaceId } });
  if (existing) return existing;
  return prisma.project.create({
    data: { name, description, workspaceId, createdById, status: "ACTIVE" },
  });
}

const web = await upsertProject("Website Redesign", alpha.id, alice.id, "Full redesign of the marketing site");
const app = await upsertProject("Mobile App", alpha.id, bob.id, "iOS and Android app development");
const infra = await upsertProject("Infrastructure", alpha.id, alice.id, "Cloud infrastructure migration");
const betaProj = await upsertProject("Beta Launch", beta.id, alice.id, "Public beta release preparations");

// ─── Tasks ────────────────────────────────────────────────────────────────

type Status = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
type Prio = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

async function upsertTask(
  title: string,
  projectId: string,
  createdById: string,
  status: Status,
  priority: Prio,
  assigneeId?: string,
  dueOffset?: number
) {
  const existing = await prisma.task.findFirst({ where: { title, projectId } });
  if (existing) return existing;
  const dueDate = dueOffset != null ? new Date(Date.now() + dueOffset * 86_400_000) : undefined;
  return prisma.task.create({
    data: { title, projectId, createdById, status, priority, assigneeId, dueDate },
  });
}

const t1 = await upsertTask("Design new landing page", web.id, alice.id, "DONE", "HIGH", bob.id);
const t2 = await upsertTask("Write homepage copy", web.id, alice.id, "IN_REVIEW", "MEDIUM", carol.id, 2);
const t3 = await upsertTask("Set up CI/CD pipeline", web.id, bob.id, "IN_PROGRESS", "HIGH", bob.id, 1);
const t4 = await upsertTask("Fix mobile navigation bug", web.id, carol.id, "TODO", "URGENT", carol.id, -2);
const t5 = await upsertTask("Implement push notifications", app.id, bob.id, "IN_PROGRESS", "HIGH", bob.id, 5);
const t6 = await upsertTask("Add dark mode support", app.id, alice.id, "TODO", "MEDIUM", carol.id, 10);
const t7 = await upsertTask("Migrate to PostgreSQL 16", infra.id, alice.id, "DONE", "URGENT", alice.id);
const t8 = await upsertTask("Configure Redis caching", infra.id, alice.id, "IN_PROGRESS", "HIGH", bob.id, 3);
const t9 = await upsertTask("Prepare press release", betaProj.id, alice.id, "TODO", "MEDIUM", alice.id, 7);
const t10 = await upsertTask("QA smoke tests", web.id, bob.id, "TODO", "HIGH", carol.id, 4);

// ─── Comments ─────────────────────────────────────────────────────────────

async function addCommentOnce(taskId: string, authorId: string, content: string) {
  const existing = await prisma.comment.findFirst({ where: { taskId, content } });
  if (!existing) await prisma.comment.create({ data: { taskId, authorId, content } });
}

await addCommentOnce(t1.id, alice.id, "Design looks great — approved!");
await addCommentOnce(t1.id, bob.id, "Sending to dev tomorrow.");
await addCommentOnce(t2.id, carol.id, "First draft is ready for review.");
await addCommentOnce(t4.id, alice.id, "This is blocking the launch, please prioritise.");
await addCommentOnce(t5.id, bob.id, "FCM integration is done, testing now.");

// ─── Activities ───────────────────────────────────────────────────────────

async function activity(workspaceId: string, actorId: string, action: string, entityName: string) {
  const existing = await prisma.activity.findFirst({ where: { workspaceId, actorId, action, entityName } });
  if (!existing) {
    await prisma.activity.create({ data: { workspaceId, actorId, action, entityType: "task", entityName } });
  }
}

await activity(alpha.id, alice.id, "created project", web.name);
await activity(alpha.id, bob.id, "created project", app.name);
await activity(alpha.id, alice.id, "created task", t1.title);
await activity(alpha.id, carol.id, "moved task from TODO to IN_REVIEW", t2.title);
await activity(alpha.id, bob.id, "moved task from IN_PROGRESS to DONE", t7.title);

console.log("Seed complete. Demo users created: owner@demo.com, admin@demo.com, member@demo.com.");
console.log("The demo password was not printed; use the configured SEED_DEMO_PASSWORD.");

await prisma.$disconnect();
