"use client";

import { HexColorPicker, HexColorInput } from "react-colorful";
import {
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@merqo/ui/primitives";

export function ColorPicker({
  value,
  onChange,
  label,
  className,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          style={{ backgroundColor: value }}
          className={cn(
            "h-11 w-11 shrink-0 cursor-pointer rounded-xl border disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        />
      </PopoverTrigger>
      <PopoverContent className="w-auto space-y-2 p-3">
        <HexColorPicker color={value} onChange={onChange} />
        <HexColorInput
          color={value}
          onChange={onChange}
          prefixed
          aria-label={`${label} hex value`}
          className="h-9 w-full rounded-lg border bg-background px-2 text-center font-mono text-sm uppercase"
        />
      </PopoverContent>
    </Popover>
  );
}
