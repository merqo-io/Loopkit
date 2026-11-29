"use client";

import { RedeemButton } from "@/app/dashboard/redeem-button";
import { PointsOffsetForm } from "@/app/dashboard/points-offset-form";
import type { StampCard } from "@/app/dashboard/card";
import type { ServeResult } from "@/app/dashboard/counter/serve-result";
import { Plant } from "@/components/plant";
import { Cup } from "@/components/cup";
import { Wheel } from "@/components/wheel";
import { ScratchCard } from "@/components/scratch-card";
import { ConfirmDialog, EmptyState } from "@merqo/ui";
import { Button } from "@merqo/ui/primitives";

const READY_CARD = "rounded-xl border border-gold bg-gold/10 p-4";
const PLAIN_CARD = "rounded-xl border bg-muted/40 p-4";

function luckyResultMessage(
  result: Extract<ServeResult, { mode: "lucky" }>,
  rewardText: string,
) {
  if (result.won) {
    return (
      <p className="mt-1 text-sm font-semibold text-gold-accent">
        Won {rewardText}!
      </p>
    );
  }
  if (result.played) {
    return (
      <p className="mt-1 text-sm text-muted-foreground">No win this time.</p>
    );
  }
  return <p className="mt-1 text-sm text-muted-foreground">{result.label}</p>;
}

// Reward-ready redemption control for a stamp-mode result. Three mutually
// exclusive shapes (offset apply form, catalog no-op note, or the classic
// RedeemButton) kept in one place so the caller's JSX has no nested ternary.
function RedemptionControl({
  mode,
  card,
  stampsRequired,
  onOffsetApplied,
  onRedeemed,
}: {
  mode?: "catalog" | "offset";
  card: StampCard;
  stampsRequired: number;
  onOffsetApplied: (card: StampCard, dollars: number) => void;
  onRedeemed: (card: StampCard) => void;
}) {
  if (mode === "offset") {
    return <PointsOffsetForm card={card} onApplied={onOffsetApplied} />;
  }
  if (mode === "catalog") {
    return (
      <p className="text-sm text-muted-foreground">
        Customer redeems their picked reward from their own card.
      </p>
    );
  }
  return (
    <RedeemButton
      card={card}
      stampsRequired={stampsRequired}
      onRedeemed={onRedeemed}
    />
  );
}

function CounterEmptyState() {
  return (
    <div data-state="empty">
      <EmptyState
        title="No customer yet"
        description="Scan a card, add a new customer, or enter a number to begin."
      />
    </div>
  );
}

type ActiveCardProps = {
  result: ServeResult | null;
  stampsRequired: number;
  rewardText: string;
  pointsRedemptionMode?: "catalog" | "offset";
  redeemOpen: boolean;
  onRedeemOpenChange: (open: boolean) => void;
  regenOpen: boolean;
  onRegenOpenChange: (open: boolean) => void;
  onConfirmRedeemPlant: () => Promise<void>;
  onConfirmRegenerate: () => Promise<void>;
  onOffsetApplied: (card: StampCard, dollars: number) => void;
  onRedeemed: (card: StampCard) => void;
};

// The Counter's right column: an explicit empty state until a customer loads,
// then the per-mechanic result block plus the regenerate-card dialog. Every
// block is the original serve-customer.tsx markup, moved not rewritten.
export function ActiveCard(props: ActiveCardProps) {
  const { result } = props;
  if (result === null) return <CounterEmptyState />;

  return (
    <div className="space-y-4">
      {result.mode === "stamp" && <StampBlock {...props} result={result} />}
      {result.mode === "lucky" && (
        <div className={result.won ? READY_CARD : PLAIN_CARD}>
          <p className="text-sm font-medium">{result.phone}</p>
          {luckyResultMessage(result, props.rewardText)}
        </div>
      )}
      {result.mode === "plant" && <PlantBlock {...props} result={result} />}
      {result.mode === "chance" && <ChanceBlock result={result} />}

      <ConfirmDialog
        open={props.regenOpen}
        onOpenChange={props.onRegenOpenChange}
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl text-muted-foreground"
          >
            Recover card access
          </Button>
        }
        title="Recover card access?"
        description={`Verify the customer for ${result.phone} before continuing. This replaces their saved card code and keeps their progress. The previous code will stop working.`}
        confirmLabel="Recover access"
        pendingLabel="Recovering…"
        onConfirm={props.onConfirmRegenerate}
      />
    </div>
  );
}

function StampBlock({
  result,
  stampsRequired,
  pointsRedemptionMode,
  onOffsetApplied,
  onRedeemed,
}: ActiveCardProps & { result: Extract<ServeResult, { mode: "stamp" }> }) {
  return (
    <div className={result.rewardReady ? READY_CARD : PLAIN_CARD}>
      <p className="text-sm font-medium">{result.phone}</p>
      <p className="mt-1 font-mono text-sm text-muted-foreground">
        {result.card.stamp_count} / {stampsRequired} stamps
      </p>
      {result.rewardReady && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-semibold text-gold-accent">
            Reward ready!
          </p>
          <RedemptionControl
            mode={pointsRedemptionMode}
            card={result.card}
            stampsRequired={stampsRequired}
            onOffsetApplied={onOffsetApplied}
            onRedeemed={onRedeemed}
          />
        </div>
      )}
    </div>
  );
}

function PlantBlock({
  result,
  rewardText,
  redeemOpen,
  onRedeemOpenChange,
  onConfirmRedeemPlant,
}: ActiveCardProps & { result: Extract<ServeResult, { mode: "plant" }> }) {
  return (
    <div className={result.rewardReady ? READY_CARD : PLAIN_CARD}>
      <div className="flex items-center gap-4">
        {result.view.variant === "cup" ? (
          <Cup
            stage={result.view.stage}
            totalStages={result.view.totalStages}
            wilting={result.view.wilting}
            className="size-24 shrink-0"
          />
        ) : (
          <Plant
            stage={result.view.stage}
            totalStages={result.view.totalStages}
            wilting={result.view.wilting}
            seed={result.phone}
            className="size-24 shrink-0"
          />
        )}
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">{result.phone}</p>
          <p className="text-sm text-muted-foreground">{result.label}</p>
          {result.rewardUnlocked && (
            <p className="text-sm font-semibold text-gold-accent">
              🌻 Bloomed! {rewardText} unlocked.
            </p>
          )}
        </div>
      </div>
      {result.rewardReady && (
        <div className="mt-4">
          <ConfirmDialog
            open={redeemOpen}
            onOpenChange={onRedeemOpenChange}
            trigger={
              <Button variant="outline" size="sm" className="rounded-xl">
                Redeem
              </Button>
            }
            title="Redeem reward?"
            description={`Redeem ${rewardText} for ${result.phone}? Any extra growth carries over to their next plant.`}
            confirmLabel="Redeem"
            pendingLabel="Redeeming…"
            onConfirm={onConfirmRedeemPlant}
          />
        </div>
      )}
    </div>
  );
}

function ChanceBlock({
  result,
}: {
  result: Extract<ServeResult, { mode: "chance" }>;
}) {
  const landed = result.view.segments.find(
    (s) => s.id === result.view.landedId,
  );
  return (
    <div className={result.wonThisTime ? READY_CARD : PLAIN_CARD}>
      <div className="flex items-center gap-4">
        {result.view.variant === "wheel" ? (
          <Wheel
            segments={result.view.segments}
            landedId={result.view.landedId}
            className="shrink-0"
          />
        ) : (
          <ScratchCard
            revealed={result.view.landedId !== null}
            label={landed?.label ?? ""}
            reward={landed?.reward ?? false}
            className="shrink-0"
          />
        )}
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">{result.phone}</p>
          <p className="text-sm text-muted-foreground">{result.label}</p>
          {result.wonThisTime && (
            <p className="text-sm font-semibold text-gold-accent">
              Won {result.rewardText}!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
