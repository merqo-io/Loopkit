"use client";

import { useEffect, useState } from "react";
import { useSaveSettings } from "@/hooks/use-save-settings";
import {
  mintStampQrAction,
  saveScanCooldownAction,
} from "@/app/dashboard/counter/stamp-qr-actions";
import {
  SCAN_COOLDOWN_OPTIONS,
  cooldownLabel,
} from "@/app/dashboard/counter/scan-cooldown";
import { usePolling } from "@merqo/ui";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@merqo/ui/primitives";

const ROTATE_MS = 60_000;

export function StampQrDialog({
  programId,
  cooldownMinutes,
  open,
  onOpenChange,
}: {
  programId: string;
  cooldownMinutes: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { pending, save } = useSaveSettings(saveScanCooldownAction);

  async function refresh() {
    try {
      const result = await mintStampQrAction(programId);
      if (result.success) {
        setSvg(result.svg);
        setError(null);
      } else {
        setError(result.error);
      }
    } catch {
      setError("Could not make the code. Check your connection.");
    }
  }

  // usePolling also pauses while the tab is hidden, so a pocketed phone stops
  // minting codes nobody can scan.
  usePolling(refresh, { intervalMs: ROTATE_MS, enabled: open });

  useEffect(() => {
    if (!open) return;
    return () => setSvg(null);
  }, [open]);

  const options = SCAN_COOLDOWN_OPTIONS.includes(
    cooldownMinutes as (typeof SCAN_COOLDOWN_OPTIONS)[number],
  )
    ? [...SCAN_COOLDOWN_OPTIONS]
    : [...SCAN_COOLDOWN_OPTIONS, cooldownMinutes].sort((a, b) => a - b);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-y-auto rounded-none sm:h-auto sm:max-h-[90dvh] sm:max-w-lg sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>Stamp QR</DialogTitle>
          <DialogDescription>
            Customers scan this with their phone camera to collect a stamp. It
            refreshes every minute, so keep this screen open.
          </DialogDescription>
        </DialogHeader>
        <div className="mx-auto flex aspect-square w-full max-w-sm items-center justify-center rounded-2xl bg-paper p-4 text-paper-foreground">
          {svg ? (
            <div
              className="size-full [&>svg]:size-full"
              // SVG from qrSvg() over a server-signed link, never user text
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <p role={error ? "alert" : "status"} className="text-sm">
              {error ?? "Making your code…"}
            </p>
          )}
        </div>
        {error && svg && (
          <p role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        )}
        <form action={save} className="space-y-2">
          <input type="hidden" name="program_id" value={programId} />
          <Label
            htmlFor="scan-cooldown"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            One stamp per customer every
          </Label>
          <div className="flex gap-2">
            <Select name="minutes" defaultValue={String(cooldownMinutes)}>
              <SelectTrigger id="scan-cooldown" className="h-11 flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {cooldownLabel(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="submit"
              disabled={pending}
              className="h-11 rounded-xl font-semibold"
            >
              Save
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
