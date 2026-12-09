import Link from "next/link";
import { Footer as SharedFooter } from "@merqo/ui";
import { Wordmark } from "./wordmark";

/**
 * loopkit's copy of the family footer. The dashboard passes
 * `showSignIn={false}`, since everyone there is already signed in.
 */
export function Footer({
  showSignIn = true,
  reserveBackToTop = false,
}: {
  showSignIn?: boolean;
  reserveBackToTop?: boolean;
}) {
  return (
    <SharedFooter
      wordmark={
        <Link
          href="/"
          aria-label="LoopKit home"
          className="transition-opacity hover:opacity-80"
        >
          <Wordmark className="text-xl" />
        </Link>
      }
      tagline="a merqo kit"
      copyright="© 2026 merqo"
      layout="compact"
      kitName="loopkit"
      showSignIn={showSignIn}
      reserveBackToTop={reserveBackToTop}
      faqHref="/faq"
    />
  );
}
