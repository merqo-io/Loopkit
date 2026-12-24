"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { claimEarnAction, claimScanAction, type EarnState } from "./actions";
import {
  AsyncSubmitButton,
  DataCollectionNotice,
  ElevatedCard,
} from "@merqo/ui";
import { Button, Input, Label } from "@merqo/ui/primitives";
import { MarketingOptIn } from "@/components/marketing-opt-in";

const initialState: EarnState = { status: "idle" };

export function EarnForm({
  orderId,
  stampToken,
  vendorName,
  shopName,
  savedPhone,
}: {
  orderId?: string;
  stampToken?: string;
  vendorName?: string;
  shopName: string | null;
  /** Masked phone of the card saved on this browser; offers a one-tap claim. */
  savedPhone?: string;
}) {
  const [state, formAction, pending] = useActionState(
    stampToken ? claimScanAction : claimEarnAction,
    initialState,
  );
  // "other" is chosen by the customer; "fallback" follows a failed one-tap.
  const [view, setView] = useState<"saved" | "other" | "fallback">("saved");
  const [dismissed, setDismissed] = useState<EarnState>();
  const phoneRef = useRef<HTMLInputElement>(null);
  if (state.fallback && view === "saved") setView("fallback");
  useEffect(() => {
    if (view !== "saved") phoneRef.current?.focus();
  }, [view]);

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
        {state.vendorId && (
          <Link
            href={`/c?v=${state.vendorId}`}
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
          >
            See your card
          </Link>
        )}
      </ElevatedCard>
    );
  }

  const linkField = stampToken ? (
    <input type="hidden" name="t" value={stampToken} />
  ) : (
    <input type="hidden" name="order" value={orderId} />
  );
  const question = (
    <p className="text-sm">Earn a stamp with {vendorName ?? "this shop"}?</p>
  );
  const error = state.status === "error" && state !== dismissed && (
    <p role="alert" className="text-sm text-destructive">
      {state.message}
    </p>
  );
  const submit = (
    <AsyncSubmitButton
      pending={pending}
      pendingChildren="Claiming…"
      className="h-11 w-full rounded-xl text-base font-semibold"
    >
      Claim stamp
    </AsyncSubmitButton>
  );

  if (savedPhone && view === "saved") {
    return (
      <ElevatedCard className="p-6">
        <form key="saved" action={formAction} className="space-y-4">
          {linkField}
          <input type="hidden" name="mode" value="saved" />
          {question}
          <p className="text-sm text-muted-foreground">
            Saved card for {savedPhone}
          </p>
          {error}
          {submit}
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            className="h-11 w-full rounded-xl"
            onClick={() => {
              setDismissed(state);
              setView("other");
            }}
          >
            Use another number
          </Button>
        </form>
      </ElevatedCard>
    );
  }

  return (
    <ElevatedCard className="p-6">
      <form key="typed" action={formAction} className="space-y-4">
        {linkField}
        {view === "other" && <input type="hidden" name="mode" value="other" />}
        {question}
        <div className="space-y-2">
          <Label
            htmlFor="earn-phone"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Your phone number
          </Label>
          <Input
            id="earn-phone"
            ref={phoneRef}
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
        {error}
        {submit}
      </form>
    </ElevatedCard>
  );
}
