/** Matches any text that contains [text], in any case. For finding words from `lib/copy` inside a longer name. */
export function containing(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}
