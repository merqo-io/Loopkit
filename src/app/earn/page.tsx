import { z } from "zod";
import { EarnForm } from "./earn-form";
import { CustomerShell } from "@/components/customer-shell";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { getShopName } from "@/lib/shop-name";
import { verifyStampToken } from "@/lib/stamp-token";
import { readSavedCard } from "@/lib/saved-card";
import { maskPhone } from "@/lib/phone";

type Shop = { shopName: string | null; savedPhone?: string };

// Only the masked phone leaves the server. Any failure means the typed form.
async function savedPhoneHint(vendorId: string): Promise<string | undefined> {
  try {
    const saved = await readSavedCard(vendorId);
    return saved ? maskPhone(saved.phone) : undefined;
  } catch {
    return undefined;
  }
}

async function shopFor(vendorId: string): Promise<Shop> {
  const [shopName, savedPhone] = await Promise.all([
    getShopName(vendorId),
    savedPhoneHint(vendorId),
  ]);
  return { shopName, savedPhone };
}

async function orderShop(order: string): Promise<Shop | null> {
  if (!z.uuid().safeParse(order).success) return null;
  const supabase = await createServiceClient();
  const { data } = await supabase.rpc("qkit_earn_vendor", {
    p_order_id: order,
  });
  const vendorId = z.uuid().safeParse(data);
  return vendorId.success ? shopFor(vendorId.data) : null;
}

async function scanShop(programId: string): Promise<Shop | null> {
  const supabase = await createServiceClient();
  const { data } = await supabase.rpc("scan_stamp_vendor", {
    p_program: programId,
  });
  const vendorId = z.uuid().safeParse(data);
  return vendorId.success ? shopFor(vendorId.data) : null;
}

function safeVerify(token: string): ReturnType<typeof verifyStampToken> {
  try {
    return verifyStampToken(token);
  } catch (error) {
    console.error("earn page token check failed", (error as Error).message);
    return { ok: false, reason: "invalid" };
  }
}

interface Props {
  searchParams: Promise<{ order?: string; t?: string }>;
}

export const revalidate = 0;

export default async function EarnPage({ searchParams }: Props) {
  const { order, t } = await searchParams;
  if (t && !order) {
    const stamp = safeVerify(t);
    const shop = stamp.ok ? await scanShop(stamp.programId) : null;
    if (!stamp.ok || !shop) {
      return (
        <CustomerShell eyebrow="Stamp card" title="Claim your stamp">
          <p className="text-sm text-muted-foreground">
            {stamp.ok || stamp.reason === "invalid"
              ? "This stamp code isn't valid. Scan the code at the counter again."
              : "This code has expired. Scan the code at the counter again."}
          </p>
        </CustomerShell>
      );
    }
    return (
      <CustomerShell eyebrow="Stamp card" title="Claim your stamp">
        <EarnForm
          stampToken={t}
          vendorName={shop.shopName ?? undefined}
          shopName={shop.shopName}
          savedPhone={shop.savedPhone}
        />
      </CustomerShell>
    );
  }
  if (!order) {
    return (
      <CustomerShell eyebrow="Stamp card" title="Claim your stamp">
        <p className="text-sm text-muted-foreground">
          This link is incomplete. Ask the shop for a new one.
        </p>
      </CustomerShell>
    );
  }

  const shop = await orderShop(order);
  return (
    <CustomerShell eyebrow="Stamp card" title="Claim your stamp">
      <EarnForm
        orderId={order}
        vendorName={shop?.shopName ?? undefined}
        shopName={shop?.shopName ?? null}
        savedPhone={shop?.savedPhone}
      />
    </CustomerShell>
  );
}
