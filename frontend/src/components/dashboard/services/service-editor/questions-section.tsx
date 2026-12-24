"use client";

import Link from "next/link";
import { useQuestions } from "@/lib/api/hooks";
import { useCurrentBusiness } from "@/lib/business/business-context";
import { serviceForm } from "@/lib/copy/services";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SensitiveMark } from "../../common";
import { Section } from "./section";

const copy = serviceForm.questions;

/** The questions asked for this service (managed in Settings → Questions). */
export function QuestionsSection({ serviceId }: { serviceId: string }) {
  const business = useCurrentBusiness();
  const questions = useQuestions(business.id);
  const list = (questions.data ?? []).filter(
    (q) => q.isActive && (q.serviceId === null || q.serviceId === serviceId),
  );
  return (
    <Section
      title={copy.title}
      description={copy.body}
      action={
        <Button asChild size="xs" variant="secondary">
          <Link href={dashboardHref(business.slug, "settings/questions")}>{copy.manage}</Link>
        </Button>
      }
    >
      {list.length === 0 ? (
        <p className="text-sm text-subtle-foreground">{copy.none}</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {list.map((q) => (
            <li key={q.id} className="flex items-center gap-2">
              <span>{q.label}</span>
              {q.required && <Badge className="h-5">{copy.required}</Badge>}
              {q.sensitive && <SensitiveMark />}
              <span className="ml-auto text-xs text-subtle-foreground">
                {q.serviceId ? copy.thisService : copy.allServices}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
