import { OnboardingForm } from "@/components/workspace/onboarding-form";
import { requireUser } from "@/lib/auth/guards";
import { Logo } from "@/components/shared/logo";

export const metadata = { title: "Create your workspace" };

export default async function OnboardingPage() {
  await requireUser();
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-ink-900">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <Logo size={48} showText={false} />
          </div>
          <h1 className="text-2xl font-bold">Create your workspace</h1>
          <p className="mt-1 text-sm text-slate-500">Give your team a home to collaborate in</p>
        </div>
        <OnboardingForm />
      </div>
    </main>
  );
}
