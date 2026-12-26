import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Notice } from "./notice";

describe("Notice", () => {
  it("says what happened, what to do about it, and offers the one thing to do", () => {
    render(
      <Notice role="alert" title="That time was just taken" action={<button type="button">Try again</button>}>
        Choose another time.
      </Notice>,
    );
    const notice = screen.getByRole("alert");
    expect(notice).toHaveTextContent("That time was just taken");
    expect(notice).toHaveTextContent("Choose another time.");
    expect(notice).toContainElement(screen.getByRole("button", { name: "Try again" }));
  });

  it("has an icon that screen readers skip, its tone's own or the one given", () => {
    const { container, rerender } = render(<Notice>Heads up</Notice>);
    expect(container.querySelector("[aria-hidden] svg")).toBeInTheDocument();
    rerender(<Notice icon={<svg data-testid="own" />}>Heads up</Notice>);
    expect(screen.getByTestId("own").closest("[aria-hidden]")).not.toBeNull();
  });
});
