import Link from "next/link";
import { richParts } from "@/lib/copy/rich";

/**
 * Draws a sentence from `lib/copy` that holds `**bold**` text or `[label](/path)` links. Only for our own copy: never
 * pass it text that a person typed, or their brackets would become links.
 */
export function RichText({ text, linkClassName }: { text: string; linkClassName?: string }) {
  return richParts(text).map((part, i) => {
    if (part.kind === "bold") return <strong key={i}>{part.text}</strong>;
    if (part.kind === "text") return part.text;
    if (/^(\/|#)/.test(part.href)) {
      return (
        <Link key={i} href={part.href} className={linkClassName}>
          {part.text}
        </Link>
      );
    }
    return (
      <a key={i} href={part.href} className={linkClassName}>
        {part.text}
      </a>
    );
  });
}
