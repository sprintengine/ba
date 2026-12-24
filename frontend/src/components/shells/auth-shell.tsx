import Link from "next/link";
import { CalendarCheck2, CreditCard } from "lucide-react";
import { AiIcon, Logo } from "@/components/brand/logo";
import { signInFrame } from "@/lib/copy/account";
import { siteMenu } from "@/lib/copy/shared";
import { RichText } from "@/components/common/rich-text";

const ICONS = [AiIcon, CalendarCheck2, CreditCard];

/** Split-screen chrome for /sign-in and /sign-up. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Link
          href="/"
          aria-label={siteMenu.homeLink}
          className="flex min-h-11 w-fit items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-rise">{children}</div>
        </div>
        <p className="text-xs text-subtle-foreground">
          <RichText
            text={signInFrame.agree}
            linkClassName="focus-ring rounded-sm underline underline-offset-2 hover:text-foreground"
          />
        </p>
      </div>
      <aside className="relative hidden overflow-hidden border-l border-border bg-surface-sunken lg:flex">
        <div
          aria-hidden
          className="absolute -top-40 -right-40 size-[36rem] rounded-full bg-[radial-gradient(circle,var(--color-iris-300)_0%,transparent_65%)] opacity-40 blur-3xl dark:opacity-20"
        />
        <div className="relative flex flex-1 flex-col justify-center gap-10 p-12 xl:p-16">
          <div className="flex max-w-md flex-col gap-3">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">{signInFrame.title}</h2>
            <p className="text-muted-foreground">{signInFrame.intro}</p>
          </div>
          <ul className="grid max-w-md gap-5">
            {signInFrame.points.map(({ title, body }, i) => {
              const Icon = ICONS[i] ?? AiIcon;
              return (
                <li key={title} className="flex gap-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-brand shadow-xs">
                    <Icon className="size-4" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium">{title}</span>
                    <span className="text-sm text-muted-foreground">{body}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </div>
  );
}
