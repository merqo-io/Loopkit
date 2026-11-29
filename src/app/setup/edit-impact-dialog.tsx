"use client";

import { useRef } from "react";
import { ConfirmDialog } from "@merqo/ui";
import { Button } from "@merqo/ui/primitives";

const SUBMIT_CLASS = "h-12 w-full rounded-xl text-base font-semibold";

export function EditImpactDialog({
  impactLines,
  pending,
  label,
}: {
  impactLines: string[] | null;
  pending: boolean;
  label: React.ReactNode;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  if (!impactLines || impactLines.length === 0) {
    return (
      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className={SUBMIT_CLASS}
      >
        {label}
      </Button>
    );
  }

  return (
    <ConfirmDialog
      trigger={
        <Button
          ref={triggerRef}
          type="button"
          size="lg"
          disabled={pending}
          className={SUBMIT_CLASS}
        >
          {label}
        </Button>
      }
      title="Save this change?"
      description="Here is what this change affects."
      consequence={
        <span className="block space-y-2 text-sm text-muted-foreground">
          {impactLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
      }
      cancelLabel="Keep editing"
      confirmLabel="Save the change"
      onConfirm={() => triggerRef.current?.form?.requestSubmit()}
    />
  );
}
