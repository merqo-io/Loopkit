"use client";

import { useActionState } from "react";
import { claimEarnAction, claimScanAction, type EarnState } from "./actions";
import {
  AsyncSubmitButton,
  DataCollectionNotice,
  ElevatedCard,
} from "@merqo/ui";
import { Input, Label } from "@merqo/ui/primitives";
import { MarketingOptIn } from "@/components/marketing-opt-in";

const initialState: EarnState = { status: "idle" };

export function EarnForm({
  orderId,
  stampToken,
  vendorName,
  shopName,
}: {
  orderId?: string;
  stampToken?: string;
  vendorName?: string;
  shopName: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    stampToken ? claimScanAction : claimEarnAction,
    initialState,
  );

  if (state.status === "success") {
    return (
      <ElevatedCard className="p-6 text-center">
        <p className="text-lg font-semibold">
          {state.stampCount}/{state.stampsRequired} stamps
        </p>
        {state.rewardText && (
          <p className="mt-1 text-sm text-muted-foreground">
            {state.rewardText}
          </p>
        )}
        {state.marketingSaveFailed && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            We could not save your offers choice. Turn it on from your card.
          </p>
        )}
      </ElevatedCard>
    );
  }

  return (
    <ElevatedCard className="p-6">
      <form action={formAction} className="space-y-4">
        {stampToken ? (
          <input type="hidden" name="t" value={stampToken} />
        ) : (
          <input type="hidden" name="order" value={orderId} />
        )}
        <p className="text-sm">
          Earn a stamp with {vendorName ?? "this shop"}?
        </p>
        <div className="space-y-2">
          <Label
            htmlFor="earn-phone"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Your phone number
          </Label>
          <Input
            id="earn-phone"
            name="phone"
            type="tel"
            required
            placeholder="9123 4567"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="earn-name"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Name (optional)
          </Label>
          <Input
            id="earn-name"
            name="name"
            placeholder="Your name"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="earn-token">Card code (if needed)</Label>
          <Input
            id="earn-token"
            name="token"
            type="password"
            autoComplete="off"
            maxLength={36}
          />
          <p className="text-xs text-muted-foreground">
            Existing cards need the saved card on this browser or its card code.
            Ask the shop for help if you have lost it.
          </p>
        </div>
        <MarketingOptIn id="earn-marketing" shopName={shopName} />
        <DataCollectionNotice purpose="track your stamp card and send reward updates" />
        {state.status === "error" && (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
        <AsyncSubmitButton
          pending={pending}
          pendingChildren="Claiming…"
          className="h-11 w-full rounded-xl text-base font-semibold"
        >
          Claim stamp
        </AsyncSubmitButton>
      </form>
    </ElevatedCard>
  );
}
