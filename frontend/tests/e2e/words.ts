/**
 * Patterns made from the website's words (`src/lib/copy`, docs/writing.md), so that a test names the copy it looks for
 * and a changed sentence doesn't break it. A plain string is enough where Playwright's own matching (part of the text,
 * any case) will do.
 */

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const any = (texts: string[]) => `(?:${texts.map(escape).join("|")})`;

/** Text that starts with one of [texts]. */
export const starts = (...texts: string[]) => new RegExp(`^${any(texts)}`);

/** Text that ends with [text]. */
export const ends = (text: string) => new RegExp(`${escape(text)}$`);

/** One of [texts], whole. */
export const exactly = (...texts: string[]) => new RegExp(`^${any(texts)}$`);

const filled = (text: string) =>
  text
    .split("*")
    .map((part) => escape(part).replaceAll("#", "\\d+"))
    .join(".+");

/** The whole of [text], where `#` stands for a number and `*` for anything: `like(copy.left("#"))`. */
export const like = (text: string) => new RegExp(`^${filled(text)}$`);

/** The same, anywhere in a longer text. */
export const within = (text: string) => new RegExp(filled(text));
