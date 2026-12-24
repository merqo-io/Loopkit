"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, X } from "lucide-react";
import { resolveTokenAction } from "@/app/dashboard/lookup-actions";
import { Button } from "@merqo/ui/primitives";
import { ScanLine } from "lucide-react";

export type ScanResolved =
  | { kind: "card"; phone: string; programId: string }
  | {
      kind: "voucher";
      phone: string;
      voucherToken: string;
      rewardText: string;
    };

export function ScanButton({
  label = "Serve a customer",
  sublabel,
  variant = "button",
  onResolved,
}: {
  label?: string;
  /** Second line, hero variant only. */
  sublabel?: string;
  /** "button" (default): full-width primary trigger. "link": small
   * secondary text trigger. "hero": the large cornered scan target that is
   * the primary action on the Counter page. */
  variant?: "button" | "link" | "hero";
  onResolved: (result: ScanResolved) => void;
}) {
  const [open, setOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let handled = false;
    let stop: (() => void) | undefined;
    (async () => {
      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        if (cancelled) return;
        const reader = new BrowserQRCodeReader();
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current ?? undefined,
          async (result, _error, callbackControls) => {
            if (!result || cancelled || handled) return;
            handled = true;
            callbackControls.stop();
            try {
              const fd = new FormData();
              fd.set("token", result.getText());
              const res = await resolveTokenAction(fd);
              if (cancelled) return;
              if (res.success) onResolved(res);
              else toast.error(res.error);
            } catch {
              if (!cancelled)
                toast.error("Could not read that code. Try again.");
            } finally {
              if (!cancelled) setOpen(false);
            }
          },
        );
        stop = () => controls.stop();
        if (cancelled || handled) stop();
      } catch {
        if (cancelled) return;
        toast.error("Could not open the camera. Check permissions.");
        setOpen(false);
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [open, onResolved]);

  return (
    <>
      {variant === "link" && (
        <Button
          type="button"
          variant="link"
          onClick={() => setOpen(true)}
          className="min-h-11 gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <Camera className="size-3.5" />
          {label}
        </Button>
      )}
      {variant === "button" && (
        <Button
          type="button"
          size="lg"
          onClick={() => setOpen(true)}
          className="h-14 w-full rounded-xl text-base font-semibold"
        >
          <Camera className="size-5" />
          {label}
        </Button>
      )}
      {variant === "hero" && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOpen(true)}
          // Touch needs its own heights: Button's coarse-pointer h-11 is a
          // separate modifier from h-auto, and the unlayered 44px min-height
          // in globals.css beats any utility that is not important.
          className="group relative isolate flex h-auto min-h-52 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-8 text-center whitespace-normal hover:border-primary hover:bg-primary/10 sm:min-h-64 pointer-coarse:h-auto pointer-coarse:min-h-52! sm:pointer-coarse:min-h-64!"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-3 -z-10 opacity-50"
          >
            <span className="absolute top-0 left-0 size-6 rounded-tl-xl border-t-2 border-l-2 border-primary" />
            <span className="absolute top-0 right-0 size-6 rounded-tr-xl border-t-2 border-r-2 border-primary" />
            <span className="absolute bottom-0 left-0 size-6 rounded-bl-xl border-b-2 border-l-2 border-primary" />
            <span className="absolute right-0 bottom-0 size-6 rounded-br-xl border-r-2 border-b-2 border-primary" />
          </span>
          <ScanLine className="size-10 text-primary" />
          <span className="text-lg font-bold tracking-tight">{label}</span>
          {sublabel && (
            <span className="text-sm text-muted-foreground">{sublabel}</span>
          )}
        </Button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-scrim p-5">
          <video
            ref={videoRef}
            className="w-full max-w-sm rounded-2xl"
            muted
            playsInline
          />
          <p className="text-sm text-scrim-foreground">
            Point at the customer&rsquo;s QR code
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setOpen(false)}
            className="rounded-xl"
          >
            <X className="size-4" /> Cancel
          </Button>
        </div>
      )}
    </>
  );
}
