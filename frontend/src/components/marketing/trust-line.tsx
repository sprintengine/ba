import { promises } from "@/lib/copy/marketing";
import { cn } from "@/lib/utils";

/** The Irish tricolour, as a small flat mark (W11). Never the harp, which is the state's emblem. */
function Tricolour() {
  return (
    <svg
      viewBox="0 0 3 2"
      aria-hidden
      className="mr-2 inline-block h-3 w-[1.125rem] rounded-[2px] align-[-0.0625rem] ring-1 ring-border"
    >
      <rect width="1" height="2" fill="#169B62" />
      <rect x="1" width="1" height="2" fill="#FFFFFF" />
      <rect x="2" width="1" height="2" fill="#FF883E" />
    </svg>
  );
}

/** "Irish-owned" and where the data is kept, on the home page and the pricing page (W10). */
export function TrustLine({ className }: { className?: string }) {
  return (
    <p className={cn("text-center text-sm text-muted-foreground", className)}>
      <Tricolour />
      {promises.trustLine}
    </p>
  );
}
