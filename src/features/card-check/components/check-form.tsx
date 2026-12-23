"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { checkStatusAction } from "../api/check-status-action";
import { openSavedCardAction } from "../api/open-saved-card-action";
import { maskPhone } from "@/lib/phone";
import { forgetCustomerProof } from "@/lib/customer-proof-actions";
import { STATUS_IDLE, type StatusState } from "../types";
import { ProgramCardStatus } from "./program-card-status";
import { BirthdayField } from "./birthday-field";
import { MarketingConsentToggle } from "./marketing-consent-toggle";
import { EraseData } from "./erase-data";
import { MarketingOptIn } from "@/components/marketing-opt-in";
import { ConfirmDialog, ListSkeleton } from "@merqo/ui";
import { Button, Input, Label } from "@merqo/ui/primitives";

export function CheckForm({
  vendorId,
  referralCode,
  shopName,
  hasSavedCard = false,
}: {
  vendorId: string;
  referralCode?: string;
  shopName: string | null;
  hasSavedCard?: boolean;
}) {
  const [submitted, formAction, pending] = useActionState(
    checkStatusAction,
    STATUS_IDLE,
  );
  // Fixed at mount: saving a card from the form refreshes the page with
  // hasSavedCard true, which must not trigger a second open.
  const [openOnMount] = useState(hasSavedCard);
  const [saved, setSaved] = useState<StatusState | null>(null);
  const openStarted = useRef(false);
  useEffect(() => {
    // The ref survives StrictMode's double effect, so the join runs once.
    if (!openOnMount || openStarted.current) return;
    openStarted.current = true;
    openSavedCardAction(vendorId)
      .catch(() => STATUS_IDLE)
      .then(setSaved);
  }, [openOnMount, vendorId]);
  // A form submission always replaces whatever opened on its own.
  const autoOpened = submitted.status === "idle";
  const state = autoOpened ? (saved ?? submitted) : submitted;
  const opening = openOnMount && autoOpened && saved === null;
  const [proofForgotten, setProofForgotten] = useState(false);
  const [switchMessage, setSwitchMessage] = useState<string | null>(null);
  const [switching, startSwitch] = useTransition();
  const found = state.status === "found" && !!state.cards && !proofForgotten;
  // Collapses the form once a card is found, so it doesn't push the reward
  // status/QR below the fold. "Not you?" reopens it; resolving a new
  // `state` re-collapses it (compared during render, not an effect, per
  // React's guidance for resetting state on a change).
  const [editingRequested, setEditingRequested] = useState(false);
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    setEditingRequested(false);
    setProofForgotten(false);
    setSwitchMessage(null);
  }
  const showForm = !found || editingRequested;

  function switchCustomer() {
    startSwitch(async () => {
      setSwitchMessage(null);
      const result = await forgetCustomerProof(vendorId).catch(() => ({
        success: false as const,
        error: "Could not forget this saved card. Try again.",
      }));
      if (!result.success) {
        setSwitchMessage(result.error);
        return;
      }
      setProofForgotten(true);
      setEditingRequested(true);
      setSwitchMessage(
        "Saved card forgotten on this browser. Enter another number to join, or paste a saved card code.",
      );
    });
  }

  const forgetButton = (
    <ConfirmDialog
      title="Forget this card?"
      description="This browser will stop showing your saved card. You will need your card code to see it again."
      confirmLabel="Forget card"
      cancelLabel="Keep card"
      onConfirm={switchCustomer}
      trigger={
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          aria-disabled={pending || switching}
          // Stays focusable (not `disabled`) because the dialog returns
          // focus here after "Forget card" while `switching` is true.
          onClick={(e) => {
            if (pending || switching) e.preventDefault();
          }}
        >
          {switching
            ? "Forgetting saved card…"
            : "Forget saved card on this browser"}
        </Button>
      }
    />
  );
  const switchStatus = switchMessage && (
    <p role="status" className="text-sm text-muted-foreground">
      {switchMessage}
    </p>
  );

  if (opening) return <ListSkeleton rows={3} label="Opening your saved card" />;

  return (
    <div className="space-y-6">
      {showForm ? (
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="vendor" value={vendorId} />
          {referralCode && (
            <input type="hidden" name="ref" value={referralCode} />
          )}
          <div className="space-y-2">
            <Label
              htmlFor="phone"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Your phone number
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              required
              placeholder="9123 4567"
              className="h-11 rounded-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="card-code">
              Saved card code (optional on this device)
            </Label>
            <Input
              id="card-code"
              name="card_code"
              autoComplete="off"
              placeholder="Paste the code from your saved card"
            />
            <p className="text-xs text-muted-foreground">
              Keep a copy of your card code. If you lose it, ask the shop to
              recover your card.
            </p>
          </div>
          <MarketingOptIn id="card-check-marketing" shopName={shopName} />
          {forgetButton}
          {switchStatus}
          <Button
            type="submit"
            disabled={pending || switching}
            className="h-11 w-full rounded-xl text-base font-semibold"
          >
            {pending ? "Checking…" : "Check my card"}
          </Button>
        </form>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing{" "}
              <span className="font-medium text-foreground">
                {autoOpened && state.phone
                  ? maskPhone(state.phone)
                  : state.phone}
              </span>
            </p>
            <Button
              type="button"
              variant="link"
              onClick={() => setEditingRequested(true)}
              className="min-h-11 shrink-0 px-2 text-xs font-semibold"
            >
              Not you? Change number
            </Button>
          </div>
          {autoOpened && forgetButton}
          {autoOpened && switchStatus}
        </div>
      )}

      {(state.status === "none" || state.status === "error") && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}

      {found && (
        <div className="space-y-4">
          {state.cards!.map((card) => (
            <ProgramCardStatus
              key={card.programId}
              vendorId={vendorId}
              card={card}
              phone={state.phone!}
              vendorAvatarUrl={state.vendorAvatarUrl ?? null}
            />
          ))}
          <BirthdayField vendorId={vendorId} phone={state.phone!} />
          {state.marketing && (
            <MarketingConsentToggle
              key={`${state.phone}-${state.marketing.granted}-${state.marketing.saveFailed}`}
              vendorId={vendorId}
              phone={state.phone!}
              initial={state.marketing}
            />
          )}
          <EraseData
            vendorId={vendorId}
            phone={state.phone!}
            shopName={shopName}
            onErased={() => {
              setProofForgotten(true);
              setEditingRequested(true);
              setSwitchMessage("Your data at this shop was deleted.");
            }}
          />
        </div>
      )}
    </div>
  );
}
