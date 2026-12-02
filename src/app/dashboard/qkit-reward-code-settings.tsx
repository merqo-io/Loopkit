"use client";

import { FormCard } from "@/components/form-card";
import { useSaveSettings } from "@/hooks/use-save-settings";
import { saveQkitRewardCodeAction } from "./settings-actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Input,
  Label,
  Button,
} from "@merqo/ui/primitives";

export function QkitRewardCodeSettings({
  current,
}: {
  current: { kind: "percent" | "fixed"; value: number } | null;
}) {
  const { pending, save } = useSaveSettings(saveQkitRewardCodeAction);

  return (
    <FormCard className="space-y-3 p-4" action={save}>
      <p className="text-sm text-muted-foreground">
        When a customer spends a reward at qkit checkout, they get a one-time
        code worth this much. Leave it off to stop offering codes.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="qkit-code-kind">Code type</Label>
          <Select name="kind" defaultValue={current?.kind ?? "none"}>
            <SelectTrigger id="qkit-code-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Off</SelectItem>
              <SelectItem value="percent">Percent off</SelectItem>
              <SelectItem value="fixed">Dollars off</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="qkit-code-value">Value</Label>
          <Input
            id="qkit-code-value"
            name="value"
            type="number"
            inputMode="decimal"
            min="0.01"
            max="100000"
            step="0.01"
            defaultValue={current?.value ?? ""}
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="h-10 w-full rounded-xl text-sm font-semibold"
      >
        Save
      </Button>
    </FormCard>
  );
}
