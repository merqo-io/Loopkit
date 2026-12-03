"use client";

import { useActionState } from "react";
import { scheduleRetirementAction } from "@/app/setup/actions";
import type { Program } from "@/lib/program";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@merqo/ui/primitives";
import { FORM_LABEL_CLASS, FormError } from "@merqo/ui";

const labelClass = FORM_LABEL_CLASS;

export function ScheduleRetirementForm({
  program,
  successors,
}: {
  program: Pick<Program, "id" | "name">;
  successors: Pick<Program, "id" | "name">[];
}) {
  const [state, formAction, pending] = useActionState(
    scheduleRetirementAction,
    {},
  );

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <input type="hidden" name="id" value={program.id} />
      <div className="space-y-2">
        <Label htmlFor="successor_id" className={labelClass}>
          Replacement card
        </Label>
        <Select name="successor_id" required defaultValue={successors[0]?.id}>
          <SelectTrigger id="successor_id" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {successors.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="date" className={labelClass}>
          Retirement date
        </Label>
        <Input
          id="date"
          name="date"
          type="date"
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "retirement-error" : undefined}
        />
      </div>
      <FormError id="retirement-error" message={state.error} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        Schedule retirement
      </Button>
    </form>
  );
}
