import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { legalPage, type LegalBlock, type LegalCopy } from "@/lib/copy/legal";
import { cn } from "@/lib/utils";
import { RichText } from "@/components/common/rich-text";
import { Notice } from "@/components/ui/notice";
import { Container, Eyebrow } from "../section";
import { LegalToc } from "./legal-toc";

/** Inline marker for details that must be filled in before publication. */
function Tbc({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded-sm bg-warning-soft px-1 py-0.5 text-[0.9em] font-medium text-warning-soft-foreground">
      [{children}]
    </mark>
  );
}

/** A sentence from `lib/copy/legal`: links and bold, and `[[To be confirmed]]` markers. */
function LegalText({ text }: { text: string }) {
  // The capture group puts each marker's words at the odd positions.
  return text
    .split(/\[\[(.+?)\]\]/)
    .map((piece, i) => (i % 2 ? <Tbc key={i}>{piece}</Tbc> : <RichText key={i} text={piece} />));
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string")
    return (
      <p>
        <LegalText text={block} />
      </p>
    );
  if ("heading" in block) return <h3>{block.heading}</h3>;
  if ("list" in block)
    return (
      <ul>
        {block.list.map((item) => (
          <li key={item}>
            <LegalText text={item} />
          </li>
        ))}
      </ul>
    );
  return (
    <div
      // Wider than a phone, so it can be focused and scrolled with the keyboard.
      tabIndex={0}
      role="region"
      aria-label={block.table.columns.join(", ")}
      className="focus-ring mt-5 overflow-x-auto rounded-xl border border-border"
    >
      <table className="w-full min-w-[32rem] border-collapse text-sm">
        <thead className="bg-surface-sunken text-left text-xs text-subtle-foreground">
          <tr>
            {block.table.columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-2.5 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.table.rows.map((row) => (
            <tr key={row[0]} className="border-t border-border-subtle">
              {row.map((cell, i) => (
                <td key={i} className={cn("px-4 py-2.5", i === 0 ? "font-medium" : "text-muted-foreground")}>
                  <LegalText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Long-form legal page: title, prominent DRAFT notice, sticky table of contents
 * on desktop (collapsible on mobile), numbered sections in a readable measure.
 */
export function LegalDocument({
  copy: { title, summary, sections },
  related,
}: {
  copy: LegalCopy;
  related: { href: string; label: string };
}) {
  const toc = sections.map(({ id, title }) => ({ id, title }));
  return (
    <Container className="pt-10 pb-24 sm:pt-12">
      <header className="max-w-3xl">
        <Eyebrow>{legalPage.eyebrow}</Eyebrow>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-base text-muted-foreground">{summary}</p>
      </header>

      <Notice
        role="note"
        aria-label={legalPage.draftLabel}
        className="mt-6 max-w-3xl leading-6 [&_strong]:font-semibold"
      >
        <RichText text={legalPage.draft} />
      </Notice>

      <div className="mt-10 grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <LegalToc items={toc} />
            <p className="mt-8 border-t border-border-subtle pt-5 text-sm text-muted-foreground">
              {legalPage.seeAlso}{" "}
              <Link
                href={related.href}
                className="text-brand underline underline-offset-4 hover:decoration-2"
              >
                {related.label}
              </Link>
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <details className="group mb-10 rounded-xl border border-border bg-surface lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {legalPage.onThisPage}
              <ChevronDown className="size-4 text-subtle-foreground transition-transform group-open:rotate-180" />
            </summary>
            <ol className="border-t border-border-subtle px-4 py-3 text-sm">
              {toc.map((item, i) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="flex gap-2 py-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <span className="tnum w-4 text-subtle-foreground">{i + 1}</span>
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          <article className="max-w-[68ch] text-[0.9375rem] leading-7 text-foreground/90 [&_a]:text-brand [&_a]:underline [&_a]:decoration-current/40 [&_a]:underline-offset-4 [&_a:hover]:decoration-current [&_h3]:mt-8 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:mt-2 [&_li]:pl-1 [&_ol]:mt-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-4 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-subtle-foreground">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-title`}
                className="scroll-mt-24 border-t border-border-subtle pt-10 pb-2 first:border-t-0 first:pt-0"
              >
                <h2
                  id={`${s.id}-title`}
                  className="flex gap-3 text-xl font-semibold tracking-tight text-foreground"
                >
                  <span className="tnum text-subtle-foreground">{i + 1}.</span>
                  {s.title}
                </h2>
                {s.body.map((block, n) => (
                  <Block key={n} block={block} />
                ))}
              </section>
            ))}
          </article>
        </div>
      </div>
    </Container>
  );
}
