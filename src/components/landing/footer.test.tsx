// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Footer } from "./footer";

describe("Footer", () => {
  it("renders the wordmark, tagline, copyright line, and sign-in link matching qkit's single-row layout", () => {
    render(<Footer />);

    expect(screen.getByRole("link", { name: "LoopKit home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByText("a merqo kit")).toBeInTheDocument();
    expect(screen.getByText("© 2026 merqo")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Vendor sign in →" }),
    ).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute(
      "href",
      "/legal/terms",
    );
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/legal/privacy",
    );
  });

  it("links to the About page", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/about",
    );
  });

  it("links to the FAQ page, including in the dashboard render", () => {
    const { unmount } = render(<Footer />);
    expect(screen.getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "/faq",
    );
    unmount();
    render(<Footer showSignIn={false} />);
    expect(screen.getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "href",
      "/faq",
    );
  });

  it("drops the sign-in link when showSignIn is false (dashboard)", () => {
    render(<Footer showSignIn={false} />);
    expect(
      screen.queryByRole("link", { name: "Vendor sign in →" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" })).toBeInTheDocument();
  });

  it("reserves room for BackToTop only when asked", () => {
    const { container, unmount } = render(<Footer />);
    expect(container.innerHTML).not.toContain("max-sm:pb-14");
    unmount();
    const reserved = render(<Footer reserveBackToTop />);
    expect(reserved.container.innerHTML).toContain("max-sm:pb-14");
  });
});
