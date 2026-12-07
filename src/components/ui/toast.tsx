"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

const ToastCtx = React.createContext<{
  toast: (msg: string, type?: ToastType) => void;
}>({ toast: () => {} });

const CONFIG: Record<ToastType, { icon: React.ReactNode; classes: string }> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />,
    classes: "bg-white border-l-4 border-l-emerald-500 dark:bg-slate-900 dark:border-emerald-500",
  },
  error: {
    icon: <XCircle className="h-4 w-4 shrink-0 text-red-500" />,
    classes: "bg-white border-l-4 border-l-red-500 dark:bg-slate-900 dark:border-red-500",
  },
  warning: {
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />,
    classes: "bg-white border-l-4 border-l-amber-500 dark:bg-slate-900 dark:border-amber-500",
  },
  info: {
    icon: <Info className="h-4 w-4 shrink-0 text-brand-500" />,
    classes: "bg-white border-l-4 border-l-brand-500 dark:bg-slate-900 dark:border-brand-500",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const toast = React.useCallback((message: string, type: ToastType = "info") => {
    const id = crypto.randomUUID();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4500);
  }, []);

  const dismiss = (id: string) => setToasts((p) => p.filter((t) => t.id !== id));

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5"
        style={{ width: "clamp(280px, 90vw, 360px)" }}
      >
        {toasts.map((t) => {
          const cfg = CONFIG[t.type];
          return (
            <div
              key={t.id}
              role="alert"
              className={cn(
                "flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3 shadow-lg animate-fade-in",
                "dark:border-slate-700",
                cfg.classes
              )}
            >
              <span className="mt-0.5">{cfg.icon}</span>
              <span className="flex-1 text-sm text-slate-800 dark:text-slate-200">{t.message}</span>
              <button
                onClick={() => dismiss(t.id)}
                className="ml-1 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return React.useContext(ToastCtx);
}
