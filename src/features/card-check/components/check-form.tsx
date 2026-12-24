"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { checkStatusAction } from "../api/check-status-action";
import { useSavedCard } from "./use-saved-card";
import { maskPhone } from "@/lib/phone";
import { forgetCustomerProof } from "@/lib/customer-proof-actions";
import { STATUS_IDLE } from "../types";
import { ProgramCardStatus } from "./program-card-status";
import { BirthdayField } from "./birthday-field";
import { MarketingConsentToggle } from "./marketing-consent-toggle";
import { EraseData } from "./erase-data";
import { RecentVisits } from "./recent-visits";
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
  // A referral link can credit the host for an existing customer too, and only
  // the submitted form carries the code, so it never opens on its own.
  const { state, autoOpened, opening, skip } = useSavedCard({
    vendorId,
    enabled: hasSavedCard && !referralCode,
    submitted,
  });
  // Set when the focused button is about to unmount.
  const focusPhone = useRef(false);
  const phoneRef = useRef<HTMLInputElement>(null);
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

  useEffect(() => {
    // The input is only mounted once the form shows.
    if (!focusPhone.current || !phoneRef.current) return;
    focusPhone.current = false;
    phoneRef.current.focus();
  });

  function switchCustomer() {
    const fromHeader = !showForm;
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
      if (fromHeader) focusPhone.current = true;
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
    <p
      id="card-switch-status"
      role="status"
      className="text-sm text-muted-foreground"
    >
      {switchMessage}
    </p>
  );

  if (opening)
    return (
      <div className="space-y-4">
        <ListSkeleton rows={3} label="Opening your saved card" />
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={() => {
            skip();
            focusPhone.current = true;
          }}
        >
          Enter number instead
        </Button>
      </div>
    );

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
              ref={phoneRef}
              // Focus lands here after a forget, so the outcome is read out
              // even though the status line has only just mounted.
              aria-describedby={
                switchMessage ? "card-switch-status" : undefined
              }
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
          <RecentVisits visits={state.history ?? []} />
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
