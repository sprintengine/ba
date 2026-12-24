import { describe, expect, it } from "vitest";
import { richParts } from "./rich";

describe("richParts", () => {
  it("leaves a plain sentence whole", () => {
    expect(richParts("Pay in person.")).toEqual([{ kind: "text", text: "Pay in person." }]);
  });

  it("finds bold text and links between plain text", () => {
    expect(richParts("Read the [terms](/legal/terms), then **save**.")).toEqual([
      { kind: "text", text: "Read the " },
      { kind: "link", text: "terms", href: "/legal/terms" },
      { kind: "text", text: ", then " },
      { kind: "bold", text: "save" },
      { kind: "text", text: "." },
    ]);
  });
});
