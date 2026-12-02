import { z } from "zod";
import { EarnForm } from "./earn-form";
import { CustomerShell } from "@/components/customer-shell";
// eslint-disable-next-line no-restricted-imports -- anonymous customer flow; the card or order token is the credential
import { createServiceClient } from "@/lib/supabase/server";
import { getShopName } from "@/lib/shop-name";
import { verifyStampToken } from "@/lib/stamp-token";

async function earnShopName(order: string): Promise<string | null> {
  if (!z.uuid().safeParse(order).success) return null;
  const supabase = await createServiceClient();
  const { data } = await supabase.rpc("qkit_earn_vendor", {
    p_order_id: order,
  });
  const vendorId = z.uuid().safeParse(data);
  return vendorId.success ? getShopName(vendorId.data) : null;
}

async function scanShopName(
  programId: string,
): Promise<{ shopName: string | null } | null> {
  const supabase = await createServiceClient();
  const { data } = await supabase.rpc("scan_stamp_vendor", {
    p_program: programId,
  });
  const vendorId = z.uuid().safeParse(data);
  if (!vendorId.success) return null;
  return { shopName: await getShopName(vendorId.data) };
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
    const shop = stamp.ok ? await scanShopName(stamp.programId) : null;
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

  const shopName = await earnShopName(order);
  return (
    <CustomerShell eyebrow="Stamp card" title="Claim your stamp">
      <EarnForm
        orderId={order}
        vendorName={shopName ?? undefined}
        shopName={shopName}
      />
    </CustomerShell>
  );
}
