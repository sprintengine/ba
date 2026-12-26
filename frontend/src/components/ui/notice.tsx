import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: { icon: <Info />, className: "border-border bg-muted text-muted-foreground" },
  info: { icon: <Info />, className: "border-info-border bg-info-soft text-info-soft-foreground" },
  success: {
    icon: <CircleCheck />,
    className: "border-success-border bg-success-soft text-success-soft-foreground",
  },
  warning: {
    icon: <TriangleAlert />,
    className: "border-warning-border bg-warning-soft text-warning-soft-foreground",
  },
  danger: {
    icon: <CircleAlert />,
    className: "border-danger-border bg-danger-soft text-danger-soft-foreground",
  },
} as const;

export type NoticeProps = Omit<React.ComponentProps<"div">, "title"> & {
  tone?: keyof typeof TONES;
  /** Says what happened in a few words; the children say what to do about it. */
  title?: React.ReactNode;
  /** In place of the tone's own icon. */
  icon?: React.ReactNode;
  /** One button, beside the text where there's room and under it where there isn't. */
  action?: React.ReactNode;
};

/**
 * A tinted message in the page: something to know before carrying on, or a request that failed. Give it
 * `role="alert"` when it answers what the user just did, so that a screen reader says it. What passes on its own is a
 * toast, and a failure that takes the whole area is an `ErrorState`.
 */
export function Notice({
  tone = "warning",
  title,
  icon = TONES[tone].icon,
  action,
  className,
  children,
  ...props
}: NoticeProps) {
  return (
    <div
      className={cn(
        "flex animate-fade-in items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm",
        TONES[tone].className,
        className,
      )}
      {...props}
    >
      <span aria-hidden className="mt-0.5 shrink-0 [&_svg]:size-4">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="min-w-0 flex-[1_1_14rem]">
          {title && <p className="font-medium">{title}</p>}
          {children}
        </div>
        {action}
      </div>
    </div>
  );
}
