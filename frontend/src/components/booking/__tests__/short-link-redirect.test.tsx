import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shortLink } from "@/lib/copy/booking";
import { ShortLinkRedirect } from "../short-link-redirect";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace }) }));

function backend(status: number, body: unknown) {
  const fetchMock = vi.fn(
    async (_input: RequestInfo | URL) =>
      new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  replace.mockClear();
});

describe("ShortLinkRedirect", () => {
  it("opens the booking's manage page for a text's short link", async () => {
    const fetchMock = backend(200, { token: "manage.token" });
    render(<ShortLinkRedirect code="abcdEFGH23" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/manage/manage.token"));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/v1/public/short-links/abcdEFGH23");
  });

  it("says when the link doesn't lead to a booking", async () => {
    backend(404, { error: { code: "NOT_FOUND", message: "Link not found" } });
    render(<ShortLinkRedirect code="abcdefghjk" />);
    expect(await screen.findByText(shortLink.body)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
