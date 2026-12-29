import { defineAdmin, type AdminLegacyAction } from "@merqo/ui/admin";

/** What LoopKit adds to the staff portal: the Programs section and its actions. */
export const admin = defineAdmin({
  kit: "loopkit",
  sections: [{ id: "programs", label: "Programs", href: "/admin/programs" }],
  capabilities: {
    "loopkit.program.deactivate": { label: "Turn program off", risk: "medium" },
    "loopkit.program.reactivate": { label: "Turn program on", risk: "low" },
    // Severe: deleting a card takes its stamps with it and cannot be undone.
    "loopkit.card.remove": { label: "Remove card", risk: "severe" },
  },
});

/**
 * Names the audit log holds that no staff capability covers: what merqo writes
 * and the retired actions that historical rows still carry. Dropping one hides
 * it from the Activity filter.
 */
export const LEGACY_ACTIONS: AdminLegacyAction[] = [
  { name: "set_program_active", label: "Program activation changed" },
  { name: "remove_card", label: "Card removed" },
  { name: "merqo_vendor_provision", label: "Vendor provisioned (merqo)" },
  { name: "set_vendor_pro", label: "Vendor Pro status changed" },
  { name: "resolve_upgrade_request", label: "Upgrade request resolved" },
  { name: "set_pricing", label: "Pricing updated" },
];
