import { approvals, connectedApps } from "@/lib/copy/account";
import { containing } from "@/test/containing";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessAiHelp, connectSteps, customerAiHelp } from "@/lib/copy/help";
import { TooltipProvider } from "@/components/ui/tooltip";
import AiAssistantHelpPage from "@/app/(marketing)/help/ai-assistant/page";
import BusinessAgentsHelpPage from "@/app/(marketing)/help/ai-agents-for-business/page";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function renderPage() {
  return render(
    <TooltipProvider>
      <AiAssistantHelpPage />
    </TooltipProvider>,
  );
}

describe("Help: Use bookanything in your AI assistant", () => {
  it("shows the server URL and both vendor guides", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://bookanything.ie");
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: customerAiHelp.title })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: customerAiHelp.address.label })).toHaveTextContent(
      "https://bookanything.ie/mcp",
    );
    expect(screen.getByRole("group", { name: customerAiHelp.developers.readOnlyLabel })).toHaveTextContent(
      "https://bookanything.ie/api/v1/mcp",
    );
    expect(screen.getByRole("heading", { level: 2, name: connectSteps.claude.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: connectSteps.chatgpt.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Claude's guide to adding a connector" })).toHaveAttribute(
      "href",
      "https://claude.com/docs/connectors/custom/add-unlisted",
    );
    expect(screen.getByRole("link", { name: "ChatGPT's guide to connecting an app" })).toHaveAttribute(
      "href",
      "https://developers.openai.com/apps-sdk/deploy/connect-chatgpt",
    );
    for (const link of screen.getAllByRole("link", { name: containing(connectedApps.title) })) {
      expect(link).toHaveAttribute("href", "/my/connected-apps");
    }
    expect(screen.getByRole("link", { name: approvals.title })).toHaveAttribute("href", "/my/approvals");
  });

  it("copies the server URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://bookanything.ie");
    const writeText = vi.fn(async () => {});
    renderPage();
    // user-event installs its own clipboard; replace it after setup.
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await user.click(screen.getByRole("button", { name: "Copy your bookanything address" }));
    expect(writeText).toHaveBeenCalledWith("https://bookanything.ie/mcp");
    expect(toast.success).toHaveBeenCalledWith(connectedApps.addressCopied);
  });
});

describe("Help: Run your business from your AI agent", () => {
  it("gives the business server URL, the vendor guides and how changes are confirmed", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://bookanything.ie");
    render(
      <TooltipProvider>
        <BusinessAgentsHelpPage />
      </TooltipProvider>,
    );
    expect(screen.getByRole("heading", { level: 1, name: businessAiHelp.title })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: businessAiHelp.address.label })).toHaveTextContent(
      "https://bookanything.ie/mcp/business",
    );
    expect(screen.getByRole("heading", { level: 2, name: businessAiHelp.approve.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: connectSteps.claude.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: connectSteps.chatgpt.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: customerAiHelp.title })).toHaveAttribute(
      "href",
      "/help/ai-assistant",
    );
  });

  it("only mentions the dashboard's assistant where Bo is offered", () => {
    const renderBusinessPage = () =>
      render(
        <TooltipProvider>
          <BusinessAgentsHelpPage />
        </TooltipProvider>,
      );
    const control = () => screen.getByRole("region", { name: businessAiHelp.control.title });
    const { unmount } = renderBusinessPage();
    expect(control()).toHaveTextContent("every AI app stops straight away.");
    expect(control()).not.toHaveTextContent(businessAiHelp.control.ownAssistant);
    unmount();
    vi.stubEnv("NEXT_PUBLIC_ASSISTANT_ENABLED", "true");
    renderBusinessPage();
    expect(control()).toHaveTextContent(
      `every AI app stops straight away. ${businessAiHelp.control.ownAssistant}`,
    );
  });

  it("is linked from the customer guide unless the business server is switched off", () => {
    const { unmount } = renderPage();
    expect(screen.getByRole("link", { name: businessAiHelp.title })).toHaveAttribute(
      "href",
      "/help/ai-agents-for-business",
    );
    unmount();
    vi.stubEnv("NEXT_PUBLIC_BUSINESS_MCP_ENABLED", "false");
    renderPage();
    expect(screen.queryByRole("link", { name: businessAiHelp.title })).not.toBeInTheDocument();
  });
});
