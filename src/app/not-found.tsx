import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Logo size={40} />
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">404</p>
        <h2 className="text-2xl font-bold tracking-tight">This page went off the grid</h2>
        <p className="mx-auto max-w-md text-sm text-slate-500">
          The page or resource you requested doesn&apos;t exist or may have been moved.
        </p>
      </div>
      <Link href="/">
        <Button variant="outline">Back to Flowgrid</Button>
      </Link>
    </div>
  );
}
