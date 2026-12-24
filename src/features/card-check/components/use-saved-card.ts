"use client";

import { useEffect, useRef, useState } from "react";
import { openSavedCardAction } from "../api/open-saved-card-action";
import { STATUS_IDLE, type StatusState } from "../types";

/**
 * Opens the card saved on this device, once, and merges the result with the
 * form's own state. A form submission always replaces what opened on its own.
 */
export function useSavedCard({
  vendorId,
  enabled,
  submitted,
}: {
  vendorId: string;
  enabled: boolean;
  submitted: StatusState;
}) {
  // Fixed at mount: saving a card from the form refreshes the page with a saved
  // card present, which must not trigger a second open.
  const [openOnMount] = useState(enabled);
  const [saved, setSaved] = useState<StatusState | null>(null);
  const [skipped, setSkipped] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    // The ref survives StrictMode's double effect, so the join runs once.
    if (!openOnMount || started.current) return;
    started.current = true;
    openSavedCardAction(vendorId)
      .catch(() => STATUS_IDLE)
      .then(setSaved);
  }, [openOnMount, vendorId]);

  const autoOpened = submitted.status === "idle";
  // A result that arrives after the customer chose to type is ignored, so it
  // cannot replace the form under them.
  const useSaved = autoOpened && !skipped;
  return {
    state: useSaved ? (saved ?? submitted) : submitted,
    autoOpened,
    opening: openOnMount && useSaved && saved === null,
    skip: () => setSkipped(true),
  };
}
