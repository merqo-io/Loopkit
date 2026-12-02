"use client";

import { useState } from "react";
import { toast } from "sonner";
import { spendVoucherAtQkitAction } from "../api/card-actions";
import { Button } from "@merqo/ui/primitives";
import { ConfirmDialog } from "@merqo/ui";

export function UseAtQkitButton({
  vendorId,
  phone,
  voucherId,
  issued = false,
}: {
  vendorId: string;
  phone: string;
  voucherId: string;
  issued?: boolean;
}) {
  const [code, setCode] = useState<string | null>(null);

  async function confirm() {
    const fd = new FormData();
    fd.set("vendor", vendorId);
    fd.set("phone", phone);
    fd.set("voucher", voucherId);
    let res: Awaited<ReturnType<typeof spendVoucherAtQkitAction>>;
    try {
      res = await spendVoucherAtQkitAction(fd);
    } catch {
      throw new Error("Something went wrong. Try again.");
    }
    if (!res.success) throw new Error(res.error);
    setCode(res.code);
  }

  async function copy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied.");
    } catch {
      toast.error("Could not copy. Select the code instead.");
    }
  }

  if (code) {
    return (
      <div className="flex w-full flex-col items-center gap-1.5">
        <p className="text-xs text-muted-foreground">
          Enter this code at QKit checkout. It works once.
        </p>
        <code className="rounded-lg border bg-paper px-3 py-1.5 font-mono text-sm font-semibold">
          {code}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={copy}
        >
          Copy code
        </Button>
      </div>
    );
  }

  if (issued) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-xl"
        onClick={() =>
          void confirm().catch((e: Error) => toast.error(e.message))
        }
      >
        Show code
      </Button>
    );
  }

  return (
    <ConfirmDialog
      title="Use at QKit checkout?"
      description="This uses up the reward and gives you a one-time code to enter when you order on QKit."
      confirmLabel="Get code"
      pendingLabel="Getting code…"
      onConfirm={confirm}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl"
        >
          Use at QKit checkout
        </Button>
      }
    />
  );
}
