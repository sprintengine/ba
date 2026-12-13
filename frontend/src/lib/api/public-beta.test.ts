import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { billingApi } from "./billing";
import { resetPublicBeta, usePublicBeta } from "./public-beta";

afterEach(() => {
  vi.restoreAllMocks();
  resetPublicBeta();
});

describe("usePublicBeta", () => {
  it("W15 is on while the backend says the beta is on", async () => {
    vi.spyOn(billingApi, "beta").mockResolvedValue({ beta: true });
    const { result } = renderHook(() => usePublicBeta());
    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it("stays off when the backend can't be reached", async () => {
    const beta = vi.spyOn(billingApi, "beta").mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => usePublicBeta());
    await waitFor(() => expect(beta).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });
});
