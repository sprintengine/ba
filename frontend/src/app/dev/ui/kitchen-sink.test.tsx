import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { KitchenSink } from "./kitchen-sink";

describe("KitchenSink", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders every section, each linked from the header", () => {
    // The list footer watches for the end of the list, which jsdom can't.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    const { container } = render(
      <TooltipProvider>
        <KitchenSink />
      </TooltipProvider>,
    );
    expect(screen.getByRole("heading", { name: "Design system" })).toBeInTheDocument();
    const links = [...container.querySelectorAll("nav a")].map((a) => a.getAttribute("href")?.slice(1));
    expect(links).toHaveLength(14);
    for (const id of links) expect(container.querySelector(`section#${id}`)).not.toBeNull();
  });
});
