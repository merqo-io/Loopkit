// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { routerPush, routerRefresh, searchParamsValue, authMock } = vi.hoisted(
  () => ({
    routerPush: vi.fn(),
    routerRefresh: vi.fn(),
    searchParamsValue: { current: "" },
    authMock: {
      signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      signUp: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    },
  }),
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush, refresh: routerRefresh }),
  useSearchParams: () => new URLSearchParams(searchParamsValue.current),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: authMock }),
}));

import { LoginForm } from "./login-form";

// Decorations follow the calendar, so the clock is pinned: ORDINARY_DAY by
// default, CHRISTMAS_DAY where a run is wanted.
const ORDINARY_DAY = new Date("2027-04-15T04:00:00Z");
const CHRISTMAS_DAY = new Date("2026-12-10T04:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(ORDINARY_DAY);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamsValue.current = "";
    authMock.signInWithOAuth.mockResolvedValue({ error: null });
    authMock.signUp.mockResolvedValue({ data: { session: {} }, error: null });
    authMock.signInWithPassword.mockResolvedValue({ error: null });
    authMock.resetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it("renders the sign-in form by default", () => {
    render(<LoginForm />);
    expect(
      screen.getByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Continue with Google/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("starts in signup mode when the mode search param is signup", () => {
    searchParamsValue.current = "mode=signup";
    render(<LoginForm />);
    expect(
      screen.getByRole("heading", { name: "Create your account" }),
    ).toBeInTheDocument();
  });

  it("shows the expired-link message when the error search param is link", () => {
    searchParamsValue.current = "error=link";
    render(<LoginForm />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That link is invalid or has expired. Request a new one.",
    );
  });

  it("calls signInWithOAuth when Continue with Google is clicked", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(
      screen.getByRole("button", { name: /Continue with Google/ }),
    );
    expect(authMock.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: expect.stringContaining("/auth/callback"),
        queryParams: { hl: "en" },
      },
    });
  });

  it("shows an inline alert when Google sign-in fails to start", async () => {
    authMock.signInWithOAuth.mockResolvedValue({
      error: { message: "OAuth unavailable" },
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(
      screen.getByRole("button", { name: /Continue with Google/ }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not sign in with Google. Try again.",
    );
  });

  it("signs in with email/password and redirects to dashboard on success", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(authMock.signInWithPassword).toHaveBeenCalledWith({
        email: "vendor@example.com",
        password: "hunter2",
      }),
    );
    expect(routerPush).toHaveBeenCalledWith("/dashboard");
    expect(routerRefresh).toHaveBeenCalled();
  });

  it("signs in on a touch tap and shows the pending label while busy", async () => {
    let resolve!: (v: { error: null }) => void;
    authMock.signInWithPassword.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Sign in" }),
    });

    const busyButton = await screen.findByRole("button", {
      name: "Signing in…",
    });
    expect(busyButton).toBeDisabled();
    resolve({ error: null });
    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/dashboard"));
  });

  it("shows an inline alert when sign-in fails", async () => {
    authMock.signInWithPassword.mockResolvedValue({
      error: { code: "invalid_credentials", message: "Invalid credentials" },
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email or password is wrong. Try again or reset your password.",
    );
    expect(routerPush).not.toHaveBeenCalled();
  });

  it("blocks submit when the email is blank", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(authMock.signInWithPassword).not.toHaveBeenCalled();
  });

  it("switches to signup mode and shows the check-your-email state when signUp returns no session", async () => {
    authMock.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(
      screen.getByRole("heading", { name: "Create your account" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(authMock.signUp).toHaveBeenCalledWith({
      email: "new@example.com",
      password: "hunter2",
      options: { emailRedirectTo: expect.stringContaining("/auth/callback") },
    });
    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(screen.getByText(/confirmation link/)).toBeInTheDocument();
  });

  it("redirects to dashboard on signup when a session is returned immediately", async () => {
    authMock.signUp.mockResolvedValue({
      data: { session: { access_token: "x" } },
      error: null,
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/dashboard"));
  });

  it("shows an inline alert when signup fails", async () => {
    authMock.signUp.mockResolvedValue({
      data: { session: null },
      error: { message: "Email already registered" },
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Email"), "dup@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not create your account.",
    );
  });

  it("shows the specific message when signup fails with weak_password", async () => {
    authMock.signUp.mockResolvedValue({
      data: { session: null },
      error: {
        code: "weak_password",
        reasons: ["length"],
        message: "Password should be at least 8 characters.",
      },
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Password is too short. Use at least 8 characters.",
    );
  });

  it("shows the requirements hint in signup mode only", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    expect(
      screen.queryByRole("button", { name: "Password requirements" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(
      screen.getByRole("button", { name: "Password requirements" }),
    ).toBeInTheDocument();
  });

  it("sends a password-reset email on a touch tap and shows the sent notice", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Forgot password?" }),
    });

    await waitFor(() =>
      expect(authMock.resetPasswordForEmail).toHaveBeenCalledWith(
        "vendor@example.com",
        {
          redirectTo: expect.stringContaining(
            "/auth/callback?next=/reset-password",
          ),
        },
      ),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      /password reset link.*vendor@example\.com/,
    );
  });

  it("shows an inline email error and does not send when Forgot password is tapped with no email", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Forgot password?" }),
    });
    expect(
      await screen.findByText(/Enter your email above/),
    ).toBeInTheDocument();
    expect(authMock.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("shows a reset error when the reset email fails", async () => {
    authMock.resetPasswordForEmail.mockResolvedValue({
      error: { message: "boom" },
    });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not send the reset link. Try again.",
    );
  });

  it("returns to sign-in from the check-your-email state", async () => {
    authMock.signUp.mockResolvedValue({ data: { session: null }, error: null });
    searchParamsValue.current = "mode=signup";
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "Hunter2!x");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await screen.findByRole("heading", { name: "Check your email" });

    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Back to sign in" }),
    });
    expect(
      await screen.findByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
  });

  async function failSignUp(error: object) {
    authMock.signUp.mockResolvedValue({ data: { session: null }, error });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Email"), "dup@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    return screen.findByRole("alert");
  }

  it.each(["user_already_exists", "email_exists"])(
    "shows the neutral sign-up line for the %s code",
    async (code) => {
      const alert = await failSignUp({ code, message: "Duplicate" });
      expect(alert).toHaveTextContent(
        "Could not create your account. Check your details, or sign in if you already have one.",
      );
      expect(alert).not.toHaveTextContent(/already has an account/);
    },
  );

  it("shows the neutral sign-up line for an unrecognised sign-up error", async () => {
    const alert = await failSignUp({ message: "Something odd" });
    expect(alert).toHaveTextContent(
      "Could not create your account. Check your details, or sign in if you already have one.",
    );
  });

  async function failSignIn(error: object) {
    authMock.signInWithPassword.mockResolvedValue({ error });
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "hunter2");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    return screen.findByRole("alert");
  }

  it("tells an unconfirmed vendor to confirm their email on sign-in", async () => {
    const alert = await failSignIn({
      code: "email_not_confirmed",
      message: "Email not confirmed",
    });
    expect(alert).toHaveTextContent("Confirm your email first.");
  });

  it("tells a rate-limited vendor to wait on sign-in", async () => {
    const alert = await failSignIn({
      code: "over_request_rate_limit",
      status: 429,
      message: "rate limit",
    });
    expect(alert).toHaveTextContent("Too many attempts.");
  });

  it("retitles the page once a sign-up confirmation is sent", async () => {
    authMock.signUp.mockResolvedValue({ data: { session: null }, error: null });
    searchParamsValue.current = "mode=signup";
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.type(screen.getByLabelText("Password"), "Hunter2!x");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(
      await screen.findByRole("heading", { name: "Check your inbox" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Create your account" }),
    ).not.toBeInTheDocument();
  });

  it("retitles the page once a reset link is sent", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "vendor@example.com");
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(
      await screen.findByRole("heading", { name: "Check your inbox" }),
    ).toBeInTheDocument();
  });
});

describe("LoginForm festive decorations", () => {
  beforeEach(() => {
    searchParamsValue.current = "";
    // jsdom has no matchMedia, which the festive strip reads to size itself.
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    vi.setSystemTime(CHRISTMAS_DAY);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("decorates the page, the card corner and the wordmark during a run", () => {
    const { container } = render(<LoginForm />);

    expect(
      container.querySelector('[data-festive="login"]'),
    ).toBeInTheDocument();
    const motif = container.querySelector(".festive-beside")!;
    expect(motif).not.toBeNull();
    expect(motif.closest("a")).toBeNull();
    expect(
      container
        .querySelector("h1")!
        .previousElementSibling?.querySelector("svg"),
    ).toBeInTheDocument();
  });

  it("renders nothing festive outside a run", () => {
    vi.setSystemTime(ORDINARY_DAY);
    const { container } = render(<LoginForm />);

    expect(
      container.querySelector("[data-festive], .festive-beside"),
    ).toBeNull();
  });
});
