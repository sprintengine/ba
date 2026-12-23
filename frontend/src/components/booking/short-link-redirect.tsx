"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { publicApi } from "@/lib/api/public";
import { errorMessage, isApiError } from "@/lib/api/client";
import { shortLink as copy } from "@/lib/copy/booking";
import { DeadEndMark } from "@/components/brand/logo";
import { FullPageLoader } from "@/components/common/feedback";
import { MinimalShell } from "@/components/shells/minimal-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** Opens the booking's manage page for a reminder text's short link, or says that the link doesn't work. */
export function ShortLinkRedirect({ code }: { code: string }) {
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    publicApi.shortLink(code).then(
      ({ token }) => live && router.replace(`/manage/${encodeURIComponent(token)}`),
      (err: unknown) => {
        if (!live) return;
        setFailure(isApiError(err) && err.status === 404 ? copy.body : errorMessage(err));
      },
    );
    return () => {
      live = false;
    };
  }, [code, router]);

  if (!failure) return <FullPageLoader label={copy.opening} />;
  return (
    <MinimalShell width="wide">
      <EmptyState
        size="lg"
        headingLevel={1}
        icon={<DeadEndMark />}
        title={copy.title}
        description={failure}
        action={
          <Button asChild variant="secondary">
            <Link href="/">{copy.home}</Link>
          </Button>
        }
      />
    </MinimalShell>
  );
}
