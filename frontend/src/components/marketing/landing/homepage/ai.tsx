import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { ai } from "@/lib/copy/marketing";
import { BUSINESS_AI_HELP_PATH } from "@/lib/oauth/app-url";
import { PrismHeading } from "../heading";
import { AiScene } from "./ai-scene";

type Point = { title: string; body: string };

/** One step of a client's own assistant booking. */
function Moment({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 text-[0.9375rem]">
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

/** The other half of the promise, always in view: a client's own assistant books and pays, and it lands the same. */
function ClientsAssistant() {
  return (
    <aside
      aria-label={ai.steps.label}
      className="mx-auto mt-10 grid w-[calc(100%-2.5rem)] max-w-[70rem] items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6 md:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]"
    >
      <Moment label={ai.steps.ask}>
        <p className="w-fit rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-primary-foreground">
          Book me a follow-up with Sam on Friday and pay for it.
        </p>
      </Moment>
      <ArrowRight className="mt-9 size-5 text-subtle-foreground max-md:mt-0 max-md:rotate-90" aria-hidden />
      <Moment label={ai.steps.pay}>
        <div className="rounded-xl border border-border px-3.5 py-2.5">
          <p className="tnum flex justify-between gap-3 font-semibold">
            Follow-up, Fri 15:30 <span>€60</span>
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Check className="size-3.5 text-success" aria-hidden /> {ai.steps.paid}
          </p>
        </div>
      </Moment>
      <ArrowRight className="mt-9 size-5 text-subtle-foreground max-md:mt-0 max-md:rotate-90" aria-hidden />
      <Moment label={ai.steps.lands}>
        <div className="rounded-xl bg-[color-mix(in_oklab,#0ea5e9_14%,var(--surface))] px-3.5 py-2.5">
          <p className="font-semibold">Rory Kane</p>
          <p className="tnum text-sm text-muted-foreground">{ai.steps.landsDetail("15:30", "€60")}</p>
        </div>
      </Moment>
      <p className="text-sm text-muted-foreground md:col-span-full">{ai.steps.note}</p>
    </aside>
  );
}

function Points({ points }: { points: Point[] }) {
  return (
    <ul className="grid gap-x-10 gap-y-5 lg:grid-cols-3">
      {points.map((p) => (
        <li key={p.title}>
          <h3 className="text-lg leading-tight font-semibold tracking-tight">{p.title}</h3>
          <p className="mt-1.5 text-[0.9375rem] leading-[1.5] text-muted-foreground">{p.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** Why it's different: connect the AI you already have and run the business through it; clients can book through theirs. */
export function AiSection() {
  return (
    <section id="ai" aria-labelledby="ai-title" className="scroll-mt-24 py-16 sm:py-24">
      <AiScene
        heading={
          <PrismHeading
            id="ai-title"
            label={ai.label}
            title={ai.title}
            lit={ai.titleEnd}
            dot
            lead={ai.body}
          />
        }
        footer={
          <Link
            href={BUSINESS_AI_HELP_PATH}
            className="focus-ring group inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold"
          >
            {ai.howToConnect}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        }
      >
        {{ owner: <Points points={ai.owner} />, customer: <Points points={ai.customer} /> }}
      </AiScene>
      <ClientsAssistant />
    </section>
  );
}
