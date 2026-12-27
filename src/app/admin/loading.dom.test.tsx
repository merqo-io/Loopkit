// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import AdminOverviewLoading from "./(overview)/loading";
import AdminActivityLoading from "./activity/loading";
import AdminProgramsLoading from "./programs/(list)/loading";
import AdminVendorsLoading from "./vendors/(list)/loading";
import AdminVendorLoading from "./vendors/[id]/loading";

describe.each([
  ["overview", AdminOverviewLoading, 5],
  ["activity", AdminActivityLoading, 0],
  ["programs", AdminProgramsLoading, 0],
  ["vendors", AdminVendorsLoading, 0],
  ["vendor page", AdminVendorLoading, 0],
])("admin %s loading", (_name, Loading, tiles) => {
  it("is busy, announces Loading and shows pulse placeholders", () => {
    const { container } = render(<Loading />);

    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Loading");
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
    expect(screen.queryAllByTestId("skeleton-tile")).toHaveLength(tiles);
  });
});
