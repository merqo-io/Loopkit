import {
  sliceAdminPage,
  type AdminVendorListState,
  type AdminVendorRow,
  type AuditLogEntry,
} from "@merqo/ui/admin";
import { z } from "zod";
import { listActivity } from "@/lib/admin-activity";
import { emailByUserId } from "@/lib/admin-data";
import {
  readStallNames,
  vendorHref,
  type StallNames,
} from "@/lib/admin-stalls";
import { isPaidEntitlement } from "@/lib/entitlement-cache";
import { programHealth, type ProgramHealth } from "@/lib/program-health";
import { readAllRows, readRowsForIds } from "@/lib/read-all-rows";
import { createServiceClient } from "@/lib/supabase/server";

// A vendor is a user who owns at least one program. Like the rest of the admin
// console, these read with the service-role client, past RLS.
type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>;

export type AdminVendorListRow = AdminVendorRow & {
  programCount: number;
  isPro: boolean;
  /** Programs that are switched on but have gone quiet. */
  quietCount: number;
  lastActivityAt: string | null;
};

export type VendorProgram = {
  id: string;
  name: string;
  active: boolean;
  health: ProgramHealth;
  customerCount: number;
};

export type VendorDetail = {
  name: string;
  email: string;
  isPro: boolean;
  programs: VendorProgram[];
  cardCount: number;
  stampsIssued: number;
  rewardsRedeemed: number;
  lastActivityAt: string | null;
  activity: AuditLogEntry[];
  stallNamesFailed: boolean;
};

// A failed stall read must not read as "this vendor has no stall name".
function displayName(
  stalls: StallNames,
  vendorId: string,
  email: string | null | undefined,
): string {
  const stall = stalls.names.get(vendorId);
  if (stall) return stall;
  return stalls.failed ? (email ?? vendorId) : "No stall name";
}

/**
 * One page of the vendors that own at least one program, with their program
 * count and Pro status from the cached merqo entitlement. The whole list is
 * built before paging because search matches emails and stall names, which
 * live outside LoopKit's tables.
 */
export async function listVendors({ q, page }: AdminVendorListState): Promise<{
  rows: AdminVendorListRow[];
  total: number;
  stallNamesFailed: boolean;
}> {
  const supabase = await createServiceClient();
  const [programsRes, proRes, stalls] = await Promise.all([
    readAllRows((start, end) =>
      supabase
        .from("programs")
        .select("id, vendor_id, active, created_at")
        .order("id", { ascending: true })
        .range(start, end),
    ),
    readAllRows((start, end) =>
      supabase
        .from("vendor_entitlements")
        .select("vendor_id, tier, valid_until")
        .order("vendor_id", { ascending: true })
        .range(start, end),
    ),
    readStallNames(supabase),
  ]);
  for (const r of [programsRes, proRes]) {
    if (r.error) throw new Error(`listVendors: ${r.error.message}`);
  }
  const pro = new Set(
    (proRes.data ?? [])
      .filter((e) => isPaidEntitlement(e))
      .map((e) => e.vendor_id),
  );
  const emails = await emailByUserId(supabase);

  const counts = new Map<string, number>();
  for (const p of programsRes.data ?? []) {
    counts.set(p.vendor_id, (counts.get(p.vendor_id) ?? 0) + 1);
  }

  const needle = q.toLowerCase();
  const matching = [...counts]
    .sort(([a], [b]) =>
      (emails.get(a) ?? "").localeCompare(emails.get(b) ?? ""),
    )
    .filter(([id]) =>
      [emails.get(id), stalls.names.get(id), id].some((field) =>
        field?.toLowerCase().includes(needle),
      ),
    )
    .map(([id, programCount]) => ({
      id,
      name: displayName(stalls, id, emails.get(id)),
      href: vendorHref(id),
      email: emails.get(id) ?? "Not set",
      programCount,
      isPro: pro.has(id),
    }));
  const slice = sliceAdminPage(matching, page);
  // Health reads cards and events, so only the vendors on this page pay for it.
  const onPage = new Set(slice.rows.map((v) => v.id));
  const pagePrograms = (programsRes.data ?? []).filter((p) =>
    onPage.has(p.vendor_id),
  );
  const { cards, events } = await readProgramRows(
    supabase,
    pagePrograms.map((p) => p.id),
    "listVendors",
  );
  const programByCard = new Map(cards.map((c) => [c.id, c.program_id]));
  const lastByProgram = latestBy(events, (e) => programByCard.get(e.card_id));
  const now = Date.now();
  const rows = slice.rows.map((vendor) => {
    const own = pagePrograms.filter((p) => p.vendor_id === vendor.id);
    const quietCount = own.filter(
      (p) =>
        p.active &&
        programHealth(
          {
            customer_count: cards.filter((c) => c.program_id === p.id).length,
            last_activity_at: lastByProgram.get(p.id) ?? null,
            created_at: p.created_at,
          },
          now,
        ) === "quiet",
    ).length;
    const lastActivityAt =
      own
        .map((p) => lastByProgram.get(p.id) ?? "")
        .sort((a, b) => b.localeCompare(a))[0] || null;
    return { ...vendor, quietCount, lastActivityAt };
  });
  return { ...slice, rows, stallNamesFailed: stalls.failed };
}

const VENDOR_ACTIVITY_LIMIT = 10;

/** The cards of these programs and every stamp event on those cards. */
async function readProgramRows(
  supabase: ServiceClient,
  programIds: string[],
  caller: string,
) {
  const cardsRes = await readRowsForIds(programIds, (batch, start, end) =>
    supabase
      .from("cards")
      .select("id, program_id, reward_count")
      .in("program_id", batch)
      .order("id", { ascending: true })
      .range(start, end),
  );
  if (cardsRes.error) {
    throw new Error(`${caller}: ${cardsRes.error.message}`);
  }
  const cards = cardsRes.data ?? [];
  const eventsRes = await readRowsForIds(
    cards.map((c) => c.id),
    (batch, start, end) =>
      supabase
        .from("stamp_events")
        .select("card_id, kind, created_at")
        .in("card_id", batch)
        .order("id", { ascending: true })
        .range(start, end),
  );
  if (eventsRes.error) {
    throw new Error(`${caller}: ${eventsRes.error.message}`);
  }
  return { cards, events: eventsRes.data ?? [] };
}

/** The newest event time under each key, for events that have one. */
function latestBy<T extends { created_at: string }>(
  events: T[],
  keyOf: (event: T) => string | undefined,
): Map<string, string> {
  const latest = new Map<string, string>();
  for (const event of events) {
    const key = keyOf(event);
    if (!key) continue;
    const previous = latest.get(key);
    if (!previous || event.created_at > previous) {
      latest.set(key, event.created_at);
    }
  }
  return latest;
}

async function readIsPro(supabase: ServiceClient, vendorId: string) {
  const { data, error } = await supabase
    .from("vendor_entitlements")
    .select("tier, valid_until")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (error) throw new Error(`loadVendor: ${error.message}`);
  return isPaidEntitlement(data);
}

async function readEmail(supabase: ServiceClient, vendorId: string) {
  const { data, error } = await supabase.auth.admin.getUserById(vendorId);
  if (error && error.code !== "user_not_found") {
    throw new Error(`loadVendor: ${error.message}`);
  }
  return data.user?.email;
}

async function readVendorActivity(vendorId: string) {
  const activity = await listActivity({
    action: null,
    from: null,
    to: null,
    page: 1,
    vendor: vendorId,
  });
  if (!activity) throw new Error("loadVendor: activity read failed");
  return activity.rows.slice(0, VENDOR_ACTIVITY_LIMIT);
}

/**
 * One vendor for their admin page, reading only their rows. Undefined for an id
 * that is not a UUID or owns no program.
 */
export async function loadVendor(
  id: string,
): Promise<VendorDetail | undefined> {
  if (!z.guid().safeParse(id).success) return undefined;
  const vendorId = id.toLowerCase();
  const supabase = await createServiceClient();
  const programs = await readAllRows((start, end) =>
    supabase
      .from("programs")
      .select("id, name, active, created_at")
      .eq("vendor_id", vendorId)
      .order("id", { ascending: true })
      .range(start, end),
  );
  if (programs.error) throw new Error(`loadVendor: ${programs.error.message}`);
  if (!programs.data?.length) return undefined;

  const [{ cards, events }, isPro, email, stalls, activity] = await Promise.all(
    [
      readProgramRows(
        supabase,
        programs.data.map((p) => p.id),
        "loadVendor",
      ),
      readIsPro(supabase, vendorId),
      readEmail(supabase, vendorId),
      readStallNames(supabase, [vendorId]),
      readVendorActivity(vendorId),
    ],
  );

  const programByCard = new Map(cards.map((c) => [c.id, c.program_id]));
  const lastByProgram = latestBy(events, (e) => programByCard.get(e.card_id));
  const lastActivityAt = latestBy(events, () => vendorId).get(vendorId) ?? null;
  const now = Date.now();

  return {
    name: displayName(stalls, vendorId, email),
    email: email ?? "Not set",
    isPro,
    programs: programs.data.map((p) => {
      const customerCount = cards.filter((c) => c.program_id === p.id).length;
      return {
        id: p.id,
        name: p.name,
        active: p.active,
        customerCount,
        health: programHealth(
          {
            customer_count: customerCount,
            last_activity_at: lastByProgram.get(p.id) ?? null,
            created_at: p.created_at,
          },
          now,
        ),
      };
    }),
    cardCount: cards.length,
    stampsIssued: events.filter((e) => e.kind === "stamp").length,
    rewardsRedeemed: cards.reduce((sum, c) => sum + c.reward_count, 0),
    lastActivityAt,
    activity,
    stallNamesFailed: stalls.failed,
  };
}
