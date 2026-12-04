"use client";

import { useState } from "react";
import { FormCard } from "@/components/form-card";
import { useSaveSettings } from "@/hooks/use-save-settings";
import type { QkitBoothOption, QkitRewardCodeCurrent } from "@/lib/qkit-booths";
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

type Kind = "none" | "percent" | "fixed" | "free_item";

function FreeItemFields({
  booths,
  initialBoothId,
  initialItemId,
}: {
  booths: QkitBoothOption[];
  initialBoothId: string;
  initialItemId: string;
}) {
  const [boothId, setBoothId] = useState(initialBoothId);
  const [itemId, setItemId] = useState(initialItemId);
  const items = booths.find((b) => b.id === boothId)?.items ?? [];

  if (booths.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        You have no QKit booths with a priced item yet. Add one in QKit first.
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="qkit-code-booth">Booth</Label>
        <Select
          name="boothId"
          value={boothId}
          onValueChange={(next) => {
            setBoothId(next);
            setItemId("");
          }}
        >
          <SelectTrigger id="qkit-code-booth" className="w-full">
            <SelectValue placeholder="Choose a booth" />
          </SelectTrigger>
          <SelectContent>
            {booths.map((booth) => (
              <SelectItem key={booth.id} value={booth.id}>
                {booth.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="qkit-code-item">Free item</Label>
        <Select
          name="itemId"
          value={itemId}
          onValueChange={setItemId}
          disabled={items.length === 0}
        >
          <SelectTrigger id="qkit-code-item" className="w-full">
            <SelectValue placeholder="Choose an item" />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export function QkitRewardCodeSettings({
  current,
  booths,
}: {
  current: QkitRewardCodeCurrent | null;
  booths: QkitBoothOption[];
}) {
  const { pending, save } = useSaveSettings(saveQkitRewardCodeAction);
  const [kind, setKind] = useState<Kind>(current?.kind ?? "none");
  const isFreeItem = kind === "free_item";

  return (
    <FormCard className="space-y-3 p-4" action={save}>
      <p className="text-sm text-muted-foreground">
        When a customer spends a reward at QKit checkout, they get a one-time
        code. It can take money off or give one menu item free at one of your
        booths. Leave it off to stop offering codes.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="qkit-code-kind">Code type</Label>
          <Select
            name="kind"
            value={kind}
            onValueChange={(next) => setKind(next as Kind)}
          >
            <SelectTrigger id="qkit-code-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Off</SelectItem>
              <SelectItem value="percent">Percent off</SelectItem>
              <SelectItem value="fixed">Dollars off</SelectItem>
              <SelectItem value="free_item">Free item</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {isFreeItem ? null : (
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
              defaultValue={
                current && current.kind !== "free_item" ? current.value : ""
              }
            />
          </div>
        )}
      </div>
      {isFreeItem ? (
        <FreeItemFields
          booths={booths}
          initialBoothId={current?.kind === "free_item" ? current.boothId : ""}
          initialItemId={current?.kind === "free_item" ? current.itemId : ""}
        />
      ) : null}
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
