"use client";
import { FormCard } from "@/components/form-card";

import { useSaveSettings } from "@/hooks/use-save-settings";
import { saveQkitEarnConfigAction } from "./settings-actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Label,
  Button,
} from "@merqo/ui/primitives";
import { ElevatedCard } from "@merqo/ui";

type Program = { id: string; name: string };

export function QkitEarnSettings({
  programs,
  current,
}: {
  programs: Program[];
  current: { programId: string; enabled: boolean } | null;
}) {
  const { pending, save } = useSaveSettings(saveQkitEarnConfigAction);

  if (programs.length === 0) {
    return (
      <ElevatedCard className="p-4 text-sm text-muted-foreground">
        Create a stamp program and its stamp card will show on every QKit order.
      </ElevatedCard>
    );
  }

  return (
    <FormCard className="space-y-3 p-4" action={save}>
      <div className="flex items-center gap-2">
        <Switch
          id="qkit-earn-enabled"
          name="enabled"
          defaultChecked={current?.enabled ?? false}
          aria-label="Show stamp card on QKit orders"
        />
        <Label htmlFor="qkit-earn-enabled" className="text-sm">
          Show stamp card on QKit orders
        </Label>
      </div>
      <p className="text-sm text-muted-foreground">
        A stamp card shows on every QKit order, and customers enter their phone
        number to collect the stamp. Turn this off to hide it.
      </p>
      <Select name="program_id" defaultValue={current?.programId || undefined}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Choose a program" />
        </SelectTrigger>
        <SelectContent>
          {programs.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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
