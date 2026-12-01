"use client";

import { useEffect } from "react";
import { writeStored } from "@merqo/ui";

// Records the program the vendor last worked the Counter in, per device.
// Sub-plan 3's "Serve a customer" CTA reads this key to route back here.
export function RememberProgram({ id }: { id: string }) {
  useEffect(() => {
    writeStored("loopkit:last-counter-program", id);
  }, [id]);
  return null;
}
