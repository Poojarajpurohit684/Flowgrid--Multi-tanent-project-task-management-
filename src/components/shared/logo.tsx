import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Flowgrid brand mark — a geometric grid/network of connected nodes rendered
 * with the primary electric-blue brand color.
 */
export function FlowgridMark({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const nodes: [number, number][] = [
    [10, 10],
    [16, 10],
    [22, 10],
    [10, 16],
    [22, 16],
    [10, 22],
    [16, 22],
    [22, 22],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Flowgrid"
      className={className}
    >
      <rect width="32" height="32" rx="9" fill="var(--color-brand-600)" />
      <g stroke="#fff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round">
        <path d="M10 10h12M10 16h12M10 22h12" />
        <path d="M10 10v12M16 10v12M22 10v12" />
      </g>
      <g fill="#fff">
        {nodes.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />
        ))}
        <circle cx="16" cy="16" r="2.6" />
      </g>
    </svg>
  );
}

/**
 * Full Flowgrid lockup: brand mark + wordmark.
 */
export function Logo({
  size = 30,
  showText = true,
  className,
  textClassName,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <FlowgridMark size={size} />
      {showText && (
        <span
          className={cn(
            "text-lg font-bold tracking-tight text-slate-900 dark:text-white",
            textClassName
          )}
        >
          Flowgrid
        </span>
      )}
    </span>
  );
}
