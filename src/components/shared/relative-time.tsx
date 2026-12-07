"use client";

import * as React from "react";
import { formatDistanceToNow, format } from "date-fns";

/**
 * Renders a relative time string updated every 60 s.
 * Uses <time dateTime={iso}> for accessibility.
 * Title shows the absolute date so a tooltip is always available.
 */
export function RelativeTime({
  date,
  className,
}: {
  date: Date | string;
  className?: string;
}) {
  const d = typeof date === "string" ? new Date(date) : date;
  const iso = d.toISOString();
  const absolute = format(d, "MMM d, yyyy 'at' HH:mm");

  const [relative, setRelative] = React.useState(() =>
    formatDistanceToNow(d, { addSuffix: true })
  );

  React.useEffect(() => {
    const update = () => setRelative(formatDistanceToNow(d, { addSuffix: true }));
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [d]);

  return (
    <time dateTime={iso} title={absolute} className={className}>
      {relative}
    </time>
  );
}
