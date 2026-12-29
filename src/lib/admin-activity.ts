import {
  ADMIN_PAGE_SIZE,
  adminActivityRange,
  adminAuditEntry,
  type AdminActivityState,
  type AuditLogEntry,
} from "@merqo/ui/admin";
import { z } from "zod";
import { vendorHref } from "@/lib/admin-stalls";
import { redactPhones } from "@/lib/phone";
import { readAllRows, readRowsForIds } from "@/lib/read-all-rows";
import { createServiceClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/types";

type Service = Awaited<ReturnType<typeof createServiceClient>>;
type Row = {
  id: string;
  admin_id: string;
  action: string;
  target_id: string | null;
  detail: Json | null;
  created_at: string;
};
type Detail = Partial<Record<string, Json>>;

const COLUMNS = "id, admin_id, action, target_id, detail, created_at";

// What `target_id` points at. Anything not listed is shown as a plain id.
const PROGRAM_ACTIONS = new Set([
  "loopkit.program.deactivate",
  "loopkit.program.reactivate",
  "set_program_active",
]);
const CARD_ACTIONS = new Set(["loopkit.card.remove", "remove_card"]);
const VENDOR_ACTIONS = new Set([
  "merqo_vendor_provision",
  "set_vendor_pro",
  "resolve_upgrade_request",
]);

const UPGRADE_STAGES: Partial<Record<string, string>> = {
  pro_granted: "Pro granted",
};

// `guid`, as the vendor page accepts: any id Postgres would hold, and nothing
// that could extend a filter string.
const isUuid = (value: unknown): value is string =>
  z.guid().safeParse(value).success;

function detailOf({ detail }: Row): Detail {
  return detail !== null && typeof detail === "object" && !Array.isArray(detail)
    ? detail
    : {};
}

/** The program a row is about: its target, or the one a removed card was in. */
function programOf(row: Row): string | null {
  let id: unknown = null;
  if (PROGRAM_ACTIONS.has(row.action)) id = row.target_id;
  if (CARD_ACTIONS.has(row.action)) id = detailOf(row).program_id;
  return isUuid(id) ? id : null;
}

/** The vendor a row is about, for the actions whose target is one. */
function vendorOf(row: Row): string | null {
  const id = VENDOR_ACTIONS.has(row.action) ? row.target_id : null;
  return isUuid(id) ? id : null;
}

// An allowlist, so nothing else stored in `detail` is ever shown.
function summarise(row: Row): string {
  const { active, pro, plan, stage, already_existed, monthly_cents } =
    detailOf(row);
  const parts: string[] = [];
  if (
    row.action === "resolve_upgrade_request" &&
    typeof stage === "string" &&
    Object.hasOwn(UPGRADE_STAGES, stage)
  ) {
    parts.push(UPGRADE_STAGES[stage]!);
  }
  if (row.action === "set_program_active" && typeof active === "boolean") {
    parts.push(active ? "Turned on" : "Turned off");
  }
  if (typeof pro === "boolean") parts.push(`Pro: ${pro ? "yes" : "no"}`);
  if (plan === "free" || plan === "pro") parts.push(`Plan: ${plan}`);
  if (typeof already_existed === "boolean") {
    parts.push(`Already set up: ${already_existed ? "yes" : "no"}`);
  }
  if (typeof monthly_cents === "number") {
    parts.push(`Monthly price: $${(monthly_cents / 100).toFixed(2)}`);
  }
  return parts.join(", ");
}

async function programNames(service: Service, ids: string[]) {
  const { data, error } = await readRowsForIds(ids, (batch, start, end) =>
    service
      .from("programs")
      .select("id, name")
      .in("id", batch)
      .order("id", { ascending: true })
      .range(start, end),
  );
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((program) => [program.id, program.name]));
}

/** Which of `ids` own a program, and so have a vendor page to link to. */
async function programOwners(service: Service, ids: string[]) {
  const { data, error } = await readRowsForIds(ids, (batch, start, end) =>
    service
      .from("programs")
      .select("vendor_id")
      .in("vendor_id", batch)
      .order("id", { ascending: true })
      .range(start, end),
  );
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((program) => program.vendor_id));
}

// A deleted account has no email left to show, so its id stands in.
async function emailOf(service: Service, id: string): Promise<string | null> {
  const { data, error } = await service.auth.admin.getUserById(id);
  if (error && error.code !== "user_not_found") {
    console.error("admin activity user read failed", error.message);
  }
  return data.user?.email ?? null;
}

async function toEntries(
  service: Service,
  rows: Row[],
): Promise<AuditLogEntry[]> {
  const programIds = rows.map(programOf).filter((id) => id !== null);
  const vendorIds = rows.map(vendorOf).filter((id) => id !== null);
  const [names, owners] = await Promise.all([
    programNames(service, programIds),
    programOwners(service, vendorIds),
  ]);
  const userIds = [...new Set([...rows.map((row) => row.admin_id), ...owners])];
  const emails = new Map(
    await Promise.all(
      userIds.map(async (id) => [id, await emailOf(service, id)] as const),
    ),
  );

  return rows.map((row) => {
    const programId = programOf(row);
    const name = names.get(programId ?? "");
    const prefix = CARD_ACTIONS.has(row.action) ? "Card in " : "";
    const vendorId = vendorOf(row);
    const vendor = vendorId && owners.has(vendorId) ? vendorId : null;
    const entry = adminAuditEntry({
      ...row,
      // `merqo_system` rows carry the vendor's own id as `admin_id`.
      actor:
        detailOf(row).actor === "merqo_system"
          ? "merqo (system)"
          : emails.get(row.admin_id),
      target: name
        ? `${prefix}${name}`
        : ((vendor && emails.get(vendor)) ?? row.target_id),
      summary: summarise(row),
    });
    // Rows written before reasons were cleaned on the way in still hold numbers.
    if (entry.reason) entry.reason = redactPhones(entry.reason);
    if (name) {
      return { ...entry, targetHref: `/admin/programs/${programId}` };
    }
    return vendor ? { ...entry, targetHref: vendorHref(vendor) } : entry;
  });
}

/**
 * The `or()` filter for one vendor's rows: theirs, about them, or about one of
 * their programs or its cards. Every id goes into the filter string, so each
 * must be a UUID.
 */
async function vendorFilter(service: Service, vendor: string) {
  const { data, error } = await readAllRows((start, end) =>
    service
      .from("programs")
      .select("id")
      .eq("vendor_id", vendor)
      .order("id", { ascending: true })
      .range(start, end),
  );
  if (error) throw new Error(error.message);
  const programs = (data ?? []).map((program) => program.id).filter(isUuid);
  const filters = [`target_id.eq.${vendor}`, `admin_id.eq.${vendor}`];
  if (programs.length) {
    const list = programs.join(",");
    filters.push(`target_id.in.(${list})`, `detail->>program_id.in.(${list})`);
  }
  return filters.join(",");
}

/**
 * One newest-first page of the audit log, filtered and counted in SQL, or null
 * when it cannot be read. A vendor value that is not a UUID gives no rows, never
 * the whole log.
 */
export async function listActivity(state: AdminActivityState): Promise<{
  rows: AuditLogEntry[];
  total: number;
  vendorName?: string | null;
} | null> {
  const asked = state.vendor ?? null;
  if (asked !== null && !isUuid(asked)) {
    return { rows: [], total: 0, vendorName: null };
  }
  try {
    const service = await createServiceClient();
    const vendor = asked?.toLowerCase();
    const scope = vendor ? await vendorFilter(service, vendor) : null;
    const named = vendor
      ? { vendorName: await emailOf(service, vendor) }
      : undefined;
    const { fromInclusive, toExclusive } = adminActivityRange(state);
    // The page and the past-the-end count must apply the same filters.
    const matching = (options: { count: "exact"; head?: boolean }) => {
      let query = service.from("admin_audit").select(COLUMNS, options);
      if (scope) query = query.or(scope);
      if (state.action) query = query.eq("action", state.action);
      if (fromInclusive) query = query.gte("created_at", fromInclusive);
      if (toExclusive) query = query.lt("created_at", toExclusive);
      return query;
    };
    const start = (state.page - 1) * ADMIN_PAGE_SIZE;
    const { data, count, error } = await matching({ count: "exact" })
      .order("created_at", { ascending: false })
      // Settles equal timestamps, so no row repeats or goes missing across pages.
      .order("id", { ascending: false })
      .range(start, start + ADMIN_PAGE_SIZE - 1);
    // PostgREST rejects an offset past the last row without a count.
    if (error?.code === "PGRST103") {
      const past = await matching({ count: "exact", head: true });
      if (past.error) throw new Error(past.error.message);
      return { rows: [], total: past.count ?? 0, ...named };
    }
    if (error) throw new Error(error.message);
    const rows = await toEntries(service, data);
    return { rows, total: count ?? 0, ...named };
  } catch (err) {
    console.error("admin activity read failed", err);
    return null;
  }
}
