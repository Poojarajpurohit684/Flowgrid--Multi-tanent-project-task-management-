"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validations";
import bcrypt from "bcryptjs";
import type { ActionResponse } from "@/types";

export async function registerUser(raw: unknown): Promise<ActionResponse> {
  const result = registerSchema.safeParse(raw);
  if (!result.success) {
    const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
    return { ok: false, error: "Validation failed", fieldErrors };
  }
  const { name, email, password } = result.data;

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return { ok: false, error: "Email already registered", fieldErrors: { email: ["Email already registered"] } };
  }

  const hash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: { name: name.trim(), email: email.toLowerCase(), passwordHash: hash },
  });

  return { ok: true, message: "Account created successfully" };
}

export async function loginUser(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const rawCallback = (formData.get("callbackUrl") as string) || "/";
  // Only allow relative paths to prevent open redirects.
  const callbackUrl = rawCallback.startsWith("/") && !rawCallback.startsWith("//") ? rawCallback : "/";

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch {
    return { ok: false, error: "Invalid email or password" } as ActionResponse;
  }
  redirect(callbackUrl);
}

export async function logoutUser() {
  await signOut({ redirect: false });
  redirect("/login");
}
