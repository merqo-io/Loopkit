"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AuthShell,
  FestiveLoginDecoration,
  FestiveMotif,
  LoginForm as SharedLoginForm,
  PasswordRequirementsHint,
  authErrorMessage,
  navigatingAway,
  type AuthErrorContext,
} from "@merqo/ui";
import { Wordmark } from "@/components/landing/wordmark";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

const LINK_EXPIRED_MESSAGE =
  "That link is invalid or has expired. Request a new one.";

const SIGNUP_FAILED_MESSAGE =
  "Could not create your account. Check your details, or sign in if you already have one.";

// A duplicate-account line would tell a stranger which emails are registered,
// so sign-up failures share one neutral sentence.
function friendlyError(error: unknown, context: AuthErrorContext): string {
  return authErrorMessage(error, context, {
    overrides: { email_exists: SIGNUP_FAILED_MESSAGE },
    ...(context === "signup" ? { fallback: SIGNUP_FAILED_MESSAGE } : {}),
  });
}

function HomeWordmark({ className }: { className: string }) {
  return (
    <Link
      href="/"
      aria-label="LoopKit home"
      className="inline-block transition-opacity hover:opacity-80"
    >
      <Wordmark className={className} />
    </Link>
  );
}

function shellHeading(sent: boolean, isSignin: boolean) {
  if (sent) {
    return {
      title: "Check your inbox",
      subtitle: "We sent you a link. It may take a minute to arrive.",
    };
  }
  if (isSignin) {
    return {
      title: "Welcome back",
      subtitle: "Sign in to your LoopKit dashboard.",
    };
  }
  return {
    title: "Create your account",
    subtitle: "Set up a LoopKit account in seconds.",
  };
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode: Mode =
    searchParams.get("mode") === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<Mode>(initialMode);
  const isSignin = mode === "signin";
  // The shell heading must not keep announcing the form once a link was sent.
  const [sent, setSent] = useState(false);

  async function enterDashboard() {
    router.push("/dashboard");
    router.refresh();
    await navigatingAway();
  }

  const heading = shellHeading(sent, isSignin);

  return (
    <AuthShell
      wordmark={
        // The ornament sits beside the link so the hover fade leaves it alone.
        <span className="relative inline-block">
          <HomeWordmark className="text-3xl" />
          <FestiveMotif />
        </span>
      }
      // No `now`: the device clock alone decides here, so there is nothing to
      // hydrate differently.
      signature={<FestiveMotif placement="corner" />}
      decoration={<FestiveLoginDecoration />}
      tagline="Loyalty for Singapore's small vendors."
      title={heading.title}
      subtitle={heading.subtitle}
    >
      <SharedLoginForm
        defaultMode={initialMode}
        onModeChange={(next) => {
          setMode(next);
          setSent(false);
        }}
        onNotice={() => setSent(true)}
        initialError={
          searchParams.get("error") === "link"
            ? LINK_EXPIRED_MESSAGE
            : undefined
        }
        emailPlaceholder="you@business.sg"
        modeTogglePrompt={{
          signin: "New to LoopKit?",
          signup: "Already have an account?",
        }}
        emailRequiredMessage="Enter your email above, then select Forgot password."
        passwordLabelSlot={(m) =>
          m === "signup" ? <PasswordRequirementsHint /> : null
        }
        mapErrorObject={friendlyError}
        confirmEmailBody={(email) => (
          <>
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">{email}</span>. Click
            it to activate your account, then sign in.
          </>
        )}
        onGoogleSignIn={async () => {
          const { error } = await createClient().auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${window.location.origin}/auth/callback`,
              queryParams: { hl: "en" },
            },
          });
          // On success the browser navigates to Google; only an early error lands here.
          if (error) {
            console.error("Google sign-in failed", error);
            return { error };
          }
        }}
        onPasswordSignIn={async (credentials) => {
          const { error } =
            await createClient().auth.signInWithPassword(credentials);
          if (error) {
            console.error("Sign-in failed", error);
            return { error };
          }
          await enterDashboard();
        }}
        onPasswordSignUp={async (credentials) => {
          // The project's Site URL points at another kit (shared Supabase), so
          // the confirmation link needs an explicit landing back on loopkit.
          const { data, error } = await createClient().auth.signUp({
            ...credentials,
            options: {
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          });
          if (error) {
            console.error("Sign-up failed", error);
            return { error };
          }
          // Email confirmation on means no session yet, so a dashboard
          // redirect would bounce back to sign-in.
          if (!data.session) {
            setSent(true);
            return { confirmEmail: credentials.email };
          }
          await enterDashboard();
        }}
        onForgotPassword={async (email) => {
          // The link lands on /auth/callback, which establishes a recovery
          // session and forwards to /reset-password.
          const { error } = await createClient().auth.resetPasswordForEmail(
            email,
            {
              redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
            },
          );
          if (error) {
            console.error("Password reset email failed", error);
            return { error };
          }
          return {
            notice: `We sent a password reset link to ${email}. Open it to choose a new password.`,
          };
        }}
      />
    </AuthShell>
  );
}
