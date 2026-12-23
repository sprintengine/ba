import Link from "next/link";
import { richParts } from "@/lib/copy/rich";
import { MenuPath } from "./help-article";

/**
 * Draws a sentence from `lib/copy/help`: `[label](/path)` links (other sites open in a new tab), `code` in backticks,
 * and `**bold**`, which is the name of a button in another app when [buttons] is set.
 */
export function HelpText({ text, buttons = false }: { text: string; buttons?: boolean }) {
  return richParts(text).map((part, i) => {
    if (part.kind === "bold")
      return buttons ? <MenuPath key={i}>{part.text}</MenuPath> : <strong key={i}>{part.text}</strong>;
    if (part.kind === "text") return <WithCode key={i} text={part.text} />;
    if (part.href.startsWith("/"))
      return (
        <Link key={i} href={part.href}>
          {part.text}
        </Link>
      );
    return (
      <a key={i} href={part.href} target="_blank" rel="noopener noreferrer">
        {part.text}
      </a>
    );
  });
}

/** Every second piece between backticks is code. */
function WithCode({ text }: { text: string }) {
  return text.split("`").map((piece, i) =>
    i % 2 ? (
      <code key={i} className="font-mono text-[0.875em]">
        {piece}
      </code>
    ) : (
      piece
    ),
  );
}

/** A numbered list of steps, or a list with bullets. */
export function HelpList({
  items,
  numbered = false,
  buttons,
}: {
  items: string[];
  numbered?: boolean;
  buttons?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List>
      {items.map((item) => (
        <li key={item}>
          <HelpText text={item} buttons={buttons} />
        </li>
      ))}
    </List>
  );
}
