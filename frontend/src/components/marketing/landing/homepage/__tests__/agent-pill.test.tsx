import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { agentPrompt } from "@/lib/copy/marketing";
import { AgentPill } from "../agent-pill";

describe("AgentPill", () => {
  it("W17 W20 shows the checked agents and copies the one prompt", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<AgentPill />);

    expect(screen.getByRole("img", { name: "Claude and Claude Code" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: agentPrompt.copy }));

    expect(writeText).toHaveBeenCalledWith("Set up online booking for my business: bookanything.ie/SKILL.md");
    expect(screen.getByRole("button", { name: agentPrompt.copied })).toBeInTheDocument();
  });
});
