import { z } from "zod";

// ─── Auth ─────────────────────────────────────────────────────────────────

export const registerSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().email("Enter a valid email address").max(254),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72)
      .regex(/[a-zA-Z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

// ─── Workspace ────────────────────────────────────────────────────────────

export const createWorkspaceSchema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters").max(60),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(2).max(60),
});

// ─── Project ─────────────────────────────────────────────────────────────

export const projectStatuses = ["ACTIVE", "COMPLETED", "ARCHIVED"] as const;

export const createProjectSchema = z.object({
  name: z.string().min(2, "Project name must be at least 2 characters").max(100),
  description: z.string().max(2000).optional().or(z.literal("")),
});

export const updateProjectSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(2000).optional().or(z.literal("")),
  status: z.enum(projectStatuses),
});

// ─── Task ────────────────────────────────────────────────────────────────

export const taskStatuses = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const;
export const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const createTaskSchema = z.object({
  title: z.string().min(2, "Task title must be at least 2 characters").max(200),
  description: z.string().max(5000).optional().or(z.literal("")),
  projectId: z.string().cuid(),
  assigneeId: z.string().cuid().nullable().optional(),
  priority: z.enum(priorities).default("MEDIUM"),
  dueDate: z.string().datetime().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(5000).optional().or(z.literal("")),
  assigneeId: z.string().cuid().nullable().optional(),
  priority: z.enum(priorities).optional(),
  status: z.enum(taskStatuses).optional(),
  dueDate: z.string().datetime().nullable().optional(),
});

export const taskFilterSchema = z.object({
  q: z.string().max(100).optional(),
  status: z.enum(taskStatuses).optional(),
  priority: z.enum(priorities).optional(),
  assignee: z.union([z.literal("me"), z.literal("unassigned"), z.string().cuid()]).optional(),
  projectId: z.string().cuid().optional(),
  overdue: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "oldest", "dueDate", "priority", "title"]).optional(),
  cursor: z.string().optional(),
});

// ─── Comment ──────────────────────────────────────────────────────────────

export const createCommentSchema = z.object({
  taskId: z.string().cuid(),
  content: z.string().min(1, "Comment cannot be empty").max(2000),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1).max(2000),
});

// ─── Invitation ──────────────────────────────────────────────────────────

export const inviteSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  role: z.enum(["ADMIN", "MEMBER"]),
});

// ─── Members ─────────────────────────────────────────────────────────────

export const changeRoleSchema = z.object({
  memberId: z.string().cuid(),
  role: z.enum(["ADMIN", "MEMBER"]),
});

// ─── Derived types ───────────────────────────────────────────────────────

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskFilter = z.infer<typeof taskFilterSchema>;
export type InviteInput = z.infer<typeof inviteSchema>;
