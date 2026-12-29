// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminOverviewLoading from "./(overview)/loading";
import AdminActivityLoading from "./activity/loading";
import AdminProgramsLoading from "./programs/(list)/loading";
import AdminVendorsLoading from "./vendors/(list)/loading";
import AdminVendorLoading from "./vendors/[id]/loading";

describe.each([
  ["overview", AdminOverviewLoading],
  ["activity", AdminActivityLoading],
  ["programs", AdminProgramsLoading],
  ["vendors", AdminVendorsLoading],
  ["vendor page", AdminVendorLoading],
])("admin %s loading", (_name, Loading) => {
  it("is busy, announces Loading and shows pulse placeholders", () => {
    const { container } = render(<Loading />);

    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Loading");
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
    expect(container.querySelector("main")).toHaveClass("max-w-screen-2xl");
  });
});
