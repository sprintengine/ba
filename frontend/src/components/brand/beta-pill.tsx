import { cn } from "@/lib/utils";

/** Beside the logo while the beta is on (docs/specs/website.md W13). The beta setting decides whether it shows. */
export function BetaPill({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-full border border-border px-2 text-2xs font-semibold text-muted-foreground",
        className,
      )}
    >
      Beta
    </span>
  );
}
