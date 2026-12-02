"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setMarketingConsentAction } from "../api/consent-actions";
import type { MarketingStatus } from "../types";
import { marketingConsentText } from "@/lib/marketing-consent";
import { ConfirmDialog } from "@merqo/ui";
import { Button, Label } from "@merqo/ui/primitives";

export function MarketingConsentToggle({
  vendorId,
  phone,
  initial,
}: {
  vendorId: string;
  phone: string;
  initial: MarketingStatus;
}) {
  const [granted, setGranted] = useState(initial.granted);
  const [pending, startTransition] = useTransition();
  const text = marketingConsentText(initial.shopName);

  async function change(next: boolean) {
    const fd = new FormData();
    fd.set("vendor", vendorId);
    fd.set("phone", phone);
    fd.set("granted", String(next));
    fd.set("marketing_shop", initial.shopName ?? "");
    const res = await setMarketingConsentAction(fd);
    if (!res.success) {
      if (next) toast.error(res.error);
      else throw new Error(res.error);
      return;
    }
    setGranted(res.granted);
    toast.success(res.granted ? "Offers turned on." : "Offers turned off.");
  }

  return (
    <div className="space-y-2 rounded-xl border p-3">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Offers by message
        </Label>
        {granted ? (
          <ConfirmDialog
            title="Stop marketing messages?"
            description="The shop will stop sending you offers. You can turn them back on here any time."
            confirmLabel="Stop messages"
            pendingLabel="Stopping…"
            onConfirm={() => change(false)}
            trigger={
              <Button type="button" variant="outline" size="sm">
                Stop marketing messages
              </Button>
            }
          />
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => change(true))}
          >
            Turn on offers
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {granted ? text : "Off. Turn on to agree: " + text}
      </p>
      {initial.saveFailed && (
        <p role="alert" className="text-xs text-destructive">
          We could not save your offers choice. Try again.
        </p>
      )}
    </div>
  );
}
