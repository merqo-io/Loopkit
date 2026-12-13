import Link from "next/link";
import { LegalPage, legalPageMetadata } from "@merqo/ui";

import { LegalWordmark } from "../wordmark";

export const metadata = legalPageMetadata("privacy");

export default function PrivacyPage() {
  return (
    <LegalPage
      doc="privacy"
      wordmark={<LegalWordmark />}
      LinkComponent={Link}
    />
  );
}
