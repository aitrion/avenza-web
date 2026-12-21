"use client";

import { AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

/**
 * Small toast system modelled on jai-mata-di's microcopy Toast. Written in-house
 * instead of adding sonner: it needs ~100 lines, no animation library, and stays
 * on our tokens. Use toasts for confirmations ("Password changed"); errors that
 * belong to a form are shown inline next to the form instead.
 */

export type ToastTone = "success" | "error" | "info";

export interface ToastOptions {
  tone?: ToastTone;
  /** Milliseconds before it disappears. Default 4500. */
  durationMs?: number;
}

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONES: Record<ToastTone, { icon: LucideIcon; iconClass: string; label: string }> = {
  success: { icon: CheckCircle2, iconClass: "text-success-strong", label: "Success" },
  error: { icon: AlertTriangle, iconClass: "text-destructive", label: "Error" },
  info: { icon: Info, iconClass: "text-primary-dark", label: "Notice" },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const notify = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = ++counter.current;
      setItems((current) => [
        ...current.slice(-2),
        { id, message, tone: options.tone ?? "success" },
      ]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), options.durationMs ?? 4_500),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4"
      >
        {items.map((item) => {
          const tone = TONES[item.tone];
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex w-full max-w-sm animate-in items-start gap-3 rounded-xl border border-slate-200 bg-card px-4 py-3 text-sm font-medium text-foreground shadow-xl duration-300 fade-in slide-in-from-top-2"
            >
              <tone.icon
                aria-hidden="true"
                className={cn("mt-0.5 size-5 shrink-0", tone.iconClass)}
              />
              <p className="min-w-0 flex-1">
                <span className="sr-only">{tone.label}: </span>
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 hover:text-foreground"
              >
                <X aria-hidden="true" className="size-4" />
                <span className="sr-only">Dismiss</span>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
