import { readAllRows } from "@/lib/read-all-rows";
import type { createServiceClient } from "@/lib/supabase/server";

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>;

type ReadResult<T> = PromiseLike<{
  data: T[] | null;
  error: { message: string } | null;
}>;
type StallRow = { vendor_id: string; stall_name: string };

// merqo owns this table, so it is outside LoopKit's generated types. A plain
// select: merqo's profile RPC would create a row for a vendor that has none.
type MerqoProfiles = {
  schema(name: "merqo"): {
    from(table: "vendor_profile"): {
      select(columns: string): {
        order(column: string): {
          range(from: number, to: number): ReadResult<StallRow>;
        };
        in(column: string, values: string[]): ReadResult<StallRow>;
      };
    };
  };
};

export type StallNames = {
  names: Map<string, string>;
  /** The read failed, so a missing name says nothing about the vendor. */
  failed: boolean;
};

export const STALL_NAMES_NOTICE = "Stall names could not be loaded.";

/**
 * Stall names for `ids`, or for every vendor. They are display names from a
 * table outside LoopKit, so a failed read is logged and reported, never thrown.
 */
export async function readStallNames(
  supabase: ServiceClient,
  ids?: string[],
): Promise<StallNames> {
  try {
    const profiles = () =>
      (supabase as unknown as MerqoProfiles)
        .schema("merqo")
        .from("vendor_profile")
        .select("vendor_id, stall_name");
    const { data, error } = ids
      ? await profiles().in("vendor_id", ids)
      : await readAllRows((from, to) =>
          profiles().order("vendor_id").range(from, to),
        );
    if (error || !data) throw new Error(error?.message ?? "no rows returned");
    return {
      names: new Map(data.map((p) => [p.vendor_id, p.stall_name])),
      failed: false,
    };
  } catch (err) {
    console.error(
      "stall names read failed",
      err instanceof Error ? err.message : "Unexpected failure",
    );
    return { names: new Map(), failed: true };
  }
}

export function vendorHref(id: string): string {
  return `/admin/vendors/${id}`;
}
