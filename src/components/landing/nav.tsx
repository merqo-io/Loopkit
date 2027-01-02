import { LandingNav, type NavUser } from "@merqo/ui";
import Link from "next/link";
import { Button } from "@merqo/ui/primitives";
import { Wordmark } from "./wordmark";
import { WAITLIST_URL } from "./waitlist";
import { NavAccount } from "./nav-account";
import { signOutAction } from "@/app/actions/auth";

export function Nav({
  authed = false,
  account = null,
}: {
  authed?: boolean;
  account?: NavUser | null;
}) {
  return (
    <LandingNav
      wordmark={
        <Link
          href="/"
          className="rounded-sm outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <Wordmark className="text-3xl" />
          <span className="sr-only">LoopKit home</span>
        </Link>
      }
      links={[
        { label: "About", href: "/about" },
        { label: "FAQ", href: "/faq" },
      ]}
      end={
        <>
          {authed && account ? (
            <NavAccount user={account} signOut={signOutAction} />
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm px-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Sign in
              </Link>
              <Button asChild size="sm" className="min-h-11">
                <a href={WAITLIST_URL}>Join the waitlist</a>
              </Button>
            </>
          )}
        </>
      }
    />
  );
}
