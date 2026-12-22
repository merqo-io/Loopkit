import Link from "next/link";
import { LegalPage, legalPageMetadata } from "@merqo/ui";

import { LegalWordmark } from "../wordmark";

export const metadata = legalPageMetadata("terms");

export default function TermsPage() {
  return (
    <LegalPage
      doc="terms"
      kit="loopkit"
      wordmark={<LegalWordmark />}
      LinkComponent={Link}
    />
  );
}
