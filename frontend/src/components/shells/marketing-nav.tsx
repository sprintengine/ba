"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { usePublicBeta } from "@/lib/api/public-beta";
import { useSignedInHint } from "@/lib/auth/signed-in-hint";
import { cn } from "@/lib/utils";
import { siteMenu } from "@/lib/copy/shared";
import { BetaPill } from "@/components/brand/beta-pill";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { INDUSTRIES } from "./industries";

const LINKS = [
  { href: "/#ai", label: siteMenu.ai },
  { href: "/#product", label: siteMenu.how },
  { href: "/#industries", label: siteMenu.examples },
  { href: "/pricing", label: siteMenu.pricing },
];

/** The floating pill: glass that the page scrolls under. Desktop shows links; phones and tablets get the menu. */
const PILL =
  "glass-chrome flex h-14 [--glass-chrome-bg:rgb(250_250_250)] w-full max-w-[70rem] items-center gap-3 rounded-[18px] pr-2 pl-[1.125rem] max-[760px]:h-[3.25rem] max-[760px]:rounded-2xl max-[760px]:pr-1.5 max-[760px]:pl-3.5";

function HomeLink({ onClick }: { onClick?: () => void }) {
  const home = usePathname() === "/";
  return (
    <Link
      href="/"
      // Not the page it's already on.
      prefetch={home ? false : undefined}
      aria-label={siteMenu.homeLink}
      onClick={onClick}
      className="focus-ring inline-flex min-h-11 shrink-0 items-center rounded-md"
    >
      <Logo />
    </Link>
  );
}

export function MarketingNav() {
  const [open, setOpen] = useState(false);
  // The beta pill beside the logo (website.md W13).
  const beta = usePublicBeta();
  const pathname = usePathname();
  // A hint, not the auth provider: marketing pages don't load Clerk (lib/auth/signed-in-hint.ts).
  const signedIn = useSignedInHint();
  // Explore is for people looking for an appointment: no sales pitch, and the way to their bookings.
  const browsing = pathname.startsWith("/explore");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3.5 z-50 flex justify-center pr-[max(0.875rem,env(safe-area-inset-right))] pl-[max(0.875rem,env(safe-area-inset-left))] before:pointer-events-none before:fixed before:inset-x-0 before:top-0 before:-z-10 before:h-[5.5rem] before:bg-linear-to-b before:from-background before:from-20% before:to-transparent before:to-60% before:[mask-image:linear-gradient(black_45%,transparent)] before:backdrop-blur-[10px] max-[760px]:top-2.5 max-[760px]:pr-[max(0.625rem,env(safe-area-inset-right))] max-[760px]:pl-[max(0.625rem,env(safe-area-inset-left))]">
      <div className={cn(PILL, "pointer-events-auto")}>
        <HomeLink />
        {beta && <BetaPill className="-ml-1" />}
        <nav aria-label={siteMenu.label} className="mx-auto hidden items-center gap-1 lg:flex">
          {(browsing ? [] : LINKS).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className="focus-ring inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          {browsing ? (
            <>
              <Button
                asChild
                variant="ghost"
                className="hidden h-10 rounded-xl px-3.5 text-muted-foreground sm:inline-flex"
              >
                <Link href="/">{siteMenu.forBusinesses}</Link>
              </Button>
              <Button asChild variant="secondary" className="h-10 rounded-xl px-4 font-semibold">
                <Link href={signedIn ? "/my/bookings" : "/sign-in"}>
                  {signedIn ? siteMenu.myBookings : siteMenu.signIn}
                </Link>
              </Button>
            </>
          ) : signedIn ? (
            <Button asChild variant="primary" className="h-10 rounded-xl px-4 font-semibold">
              <Link href="/dashboard">
                {siteMenu.dashboard} <ArrowRight />
              </Link>
            </Button>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                className="hidden h-10 rounded-xl px-3.5 text-muted-foreground sm:inline-flex"
              >
                <Link href="/sign-in">{siteMenu.signIn}</Link>
              </Button>
              <Button asChild variant="primary" className="h-10 rounded-xl px-4 font-semibold">
                {/* In view on every visit: the ones further down each page prefetch it for those still reading. */}
                <Link href="/sign-up" prefetch={false}>
                  {siteMenu.start}
                </Link>
              </Button>
            </>
          )}
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              aria-label={siteMenu.open}
              className="focus-ring inline-flex size-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent lg:hidden [&_svg]:size-5"
            >
              <Menu />
            </Dialog.Trigger>
            <MobileMenu signedIn={signedIn} pathname={pathname} close={() => setOpen(false)} />
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}

/** The pill grows into a glass panel: big links, the industries, and the two actions within thumb reach. */
function MobileMenu({
  signedIn,
  pathname,
  close,
}: {
  signedIn: boolean;
  pathname: string;
  close: () => void;
}) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-[7px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <Dialog.Content
        aria-describedby={undefined}
        className="fixed inset-x-3.5 top-3.5 z-50 flex max-h-[calc(100dvh-1.75rem)] flex-col overflow-hidden rounded-[22px] border border-(--glass-overlay-border) bg-surface-raised/95 shadow-xl backdrop-blur-2xl backdrop-saturate-150 outline-none data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in max-[760px]:inset-x-2.5 max-[760px]:top-2.5 max-[760px]:max-h-[calc(100dvh-1.25rem)] sm:left-auto sm:w-[26rem]"
      >
        <Dialog.Title className="sr-only">{siteMenu.title}</Dialog.Title>
        <div className="flex h-14 shrink-0 items-center justify-between pr-2 pl-[1.125rem] max-[760px]:h-[3.25rem] max-[760px]:pr-1.5 max-[760px]:pl-3.5">
          <HomeLink onClick={close} />
          <Dialog.Close
            aria-label={siteMenu.close}
            className="focus-ring inline-flex size-11 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent [&_svg]:size-5"
          >
            <X />
          </Dialog.Close>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 pb-3">
          <nav aria-label={siteMenu.phoneLabel} className="flex flex-col">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={close}
                aria-current={pathname === l.href ? "page" : undefined}
                className="focus-ring flex min-h-13 items-center justify-between rounded-xl px-3 text-[1.375rem] font-semibold tracking-[-0.025em] transition-colors hover:bg-accent aria-[current=page]:bg-accent"
              >
                {l.label}
                <ArrowRight className="size-4 text-subtle-foreground" />
              </Link>
            ))}
          </nav>
          <p className="mt-4 px-3 pb-1.5 text-xs font-semibold text-subtle-foreground">
            {siteMenu.kindsOfBusiness}
          </p>
          <ul className="grid grid-cols-2 gap-1.5">
            {INDUSTRIES.map((i) => (
              <li key={i.slug}>
                <Link
                  href={`/for/${i.slug}`}
                  onClick={close}
                  className="focus-ring flex min-h-11 items-center justify-between gap-1 rounded-xl bg-surface/60 px-3 text-sm font-medium shadow-xs ring-1 ring-border-subtle transition-colors hover:bg-surface dark:bg-surface-raised/60"
                >
                  {i.short}
                  <ArrowUpRight className="size-3.5 shrink-0 text-subtle-foreground" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-2">
            {signedIn ? (
              <Button asChild variant="primary" size="xl" block className="rounded-[14px] font-semibold">
                <Link href="/dashboard" onClick={close}>
                  {siteMenu.openDashboard}
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="primary" size="xl" block className="rounded-[14px] font-semibold">
                  <Link href="/sign-up" onClick={close}>
                    {siteMenu.start} <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="xl" block className="rounded-[14px] font-semibold">
                  <Link href="/sign-in" onClick={close}>
                    {siteMenu.signIn}
                  </Link>
                </Button>
              </>
            )}
            <p className="pt-1 text-center text-xs text-subtle-foreground">{siteMenu.freeNote}</p>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
