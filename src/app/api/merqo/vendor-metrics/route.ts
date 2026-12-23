import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { listAllUsers } from "@/lib/list-all-users";
import { bearerOk } from "@/lib/merqo-auth";
import {
  buildVendorMetrics,
  sevenDayWindowStart,
} from "@/lib/merqo-vendor-metrics";

export const revalidate = 0;

const querySchema = z.object({ email: z.email() });

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>;

function upstreamUnavailable(message: string | undefined) {
  console.error("merqo vendor-metrics: read failed", message);
  return NextResponse.json({ error: "Upstream unavailable" }, { status: 503 });
}

// The hub gives up after 2000 ms, so every figure is a head-only count. The
// inner joins are what scope each count to one vendor.
function countEvents(supabase: ServiceClient, userId: string, since: string) {
  return supabase
    .from("stamp_events")
    .select("id, cards!card_id!inner(programs!program_id!inner(vendor_id))", {
      count: "exact",
      head: true,
    })
    .eq("cards.programs.vendor_id", userId)
    .gte("created_at", since);
}

// Mirrors classifyActivity, so the hub agrees with the Stats page: a winning
// visit counts as both a visit and a reward.
async function readCounts(
  supabase: ServiceClient,
  userId: string,
  since: string,
) {
  const [visits, redeems, wins, cards] = await Promise.all([
    countEvents(supabase, userId, since).in("kind", ["stamp", "visit"]),
    countEvents(supabase, userId, since).eq("kind", "redeem"),
    countEvents(supabase, userId, since)
      .eq("kind", "visit")
      .eq("payload->>won", "true"),
    supabase
      .from("cards")
      .select("id, programs!program_id!inner(vendor_id)", {
        count: "exact",
        head: true,
      })
      .eq("programs.vendor_id", userId),
  ]);
  const results = [visits, redeems, wins, cards];
  const failed = results.find((r) => r.error || r.count === null);
  if (failed) return { error: failed.error?.message ?? "count missing" };
  return {
    visits7d: visits.count ?? 0,
    rewards7d: (redeems.count ?? 0) + (wins.count ?? 0),
    cards: cards.count ?? 0,
  };
}

export async function GET(request: Request) {
  if (!bearerOk(request, "MERQO_METRICS_SECRET")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    email: searchParams.get("email") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "email required" }, { status: 400 });
  }

  const supabase = await createServiceClient();

  const usersRes = await listAllUsers(supabase);
  if (usersRes.error) return upstreamUnavailable(usersRes.error.message);

  const key = parsed.data.email.toLowerCase();
  const user = (usersRes.data?.users ?? []).find(
    (u) => u.email?.toLowerCase() === key,
  );
  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const nowMs = Date.now();
  const counts = await readCounts(
    supabase,
    user.id,
    sevenDayWindowStart(nowMs),
  );
  if ("error" in counts) return upstreamUnavailable(counts.error);

  return NextResponse.json(buildVendorMetrics(counts, nowMs));
}
