"use client";

import { useEffect, useState } from "react";
import { billingApi } from "./billing";

let request: Promise<boolean> | null = null;

/** One request per page load, shared by every caller. Off when the backend can't be reached. */
function fetchBeta(): Promise<boolean> {
  request ??= billingApi.beta().then(
    (info) => info.beta,
    () => false,
  );
  return request;
}

/** Test hook: forget the shared request. */
export function resetPublicBeta() {
  request = null;
}

/**
 * Whether the beta is on, for the website's beta pill and offer (website.md W13 to W15), read in the browser. The
 * marketing pages are prerendered and never revalidated (open-next.config.ts), so a read on the server would freeze
 * the build's answer. The dashboard reads the same endpoint with `useBeta()`.
 */
export function usePublicBeta(): boolean {
  const [beta, setBeta] = useState(false);
  useEffect(() => {
    let live = true;
    void fetchBeta().then((on) => {
      if (live) setBeta(on);
    });
    return () => {
      live = false;
    };
  }, []);
  return beta;
}
