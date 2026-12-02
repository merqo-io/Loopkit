"use client";

import { useState } from "react";
import { formatShortDate } from "@merqo/ui";

export function VisitsBars({
  data,
  priorCount = 0,
  axisClassName = "",
  rawDateTitles = false,
}: {
  data: { date: string; count: number }[];
  priorCount?: number;
  axisClassName?: string;
  rawDateTitles?: boolean;
}) {
  const max = Math.max(1, ...data.map((bar) => bar.count));
  const first = data[0];
  const last = data[data.length - 1];
  const [selected, setSelected] = useState<string | null>(null);
  const describe = (bar: { date: string; count: number }) =>
    `${rawDateTitles ? bar.date : formatShortDate(bar.date)}: ${bar.count}`;
  const picked = data.find((bar) => bar.date === selected);
  return (
    <>
      <div className="flex h-24 items-end gap-[3px] pointer-coarse:overflow-x-auto">
        {data.map((bar, index) => (
          <button
            key={bar.date}
            type="button"
            aria-label={describe(bar)}
            aria-pressed={selected === bar.date}
            onClick={() => setSelected(selected === bar.date ? null : bar.date)}
            className="flex h-full min-w-0 flex-1 items-end pointer-coarse:min-w-11"
          >
            <span
              title={describe(bar)}
              className={`block w-full rounded-t ${index < priorCount ? "bg-primary/30" : "bg-primary/70"}`}
              style={{ height: `${Math.max(4, (bar.count / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="border-t border-border" />
      {data.length > 0 && (
        <p role="status" className="mt-1 min-h-4 text-xs text-muted-foreground">
          {picked ? describe(picked) : "Tap a bar to see that day."}
        </p>
      )}
      {first && last && (
        <div
          className={`flex justify-between text-[0.625rem] text-muted-foreground ${axisClassName}`}
        >
          <span>{formatShortDate(first.date)}</span>
          <span>{formatShortDate(last.date)}</span>
        </div>
      )}
    </>
  );
}
