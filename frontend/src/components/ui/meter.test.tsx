import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Meter } from "./meter";

const fill = (bar: HTMLElement) => (bar.firstElementChild as HTMLElement).style.width;

describe("Meter", () => {
  it("measures a value against its maximum, for the eye and for screen readers", () => {
    render(<Meter label="Bookings this month" value={25} max={100} valueText="75 left" />);
    const meter = screen.getByRole("meter", { name: "Bookings this month" });
    expect(meter).toHaveAttribute("aria-valuenow", "25");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
    expect(meter).toHaveAttribute("aria-valuetext", "75 left");
    expect(fill(meter)).toBe("25%");
  });

  it("stops at full when more than the maximum is used, and when there's nothing to use", () => {
    render(
      <>
        <Meter label="Over" value={130} max={100} />
        <Meter label="None" value={0} max={0} />
      </>,
    );
    const over = screen.getByRole("meter", { name: "Over" });
    expect(over).toHaveAttribute("aria-valuenow", "100");
    expect(fill(over)).toBe("100%");
    expect(fill(screen.getByRole("meter", { name: "None" }))).toBe("100%");
  });

  it("is a progress bar for something being worked through, and hidden when the text beside it says it all", () => {
    const { container } = render(
      <>
        <Meter kind="progress" label="Setup" value={40} />
        <Meter label={null} value={40} />
      </>,
    );
    expect(screen.getByRole("progressbar", { name: "Setup" })).toBeInTheDocument();
    expect(container.lastElementChild).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("meter")).toBeNull();
  });
});
