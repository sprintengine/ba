"use client";

import { useEffect, useState } from "react";
import { agentPrompt as t } from "@/lib/copy/marketing";
import { publicHost } from "@/lib/oauth/app-url";
import { cn, copyText } from "@/lib/utils";
import { toast } from "@/components/ui/toast";

/** Claude's brand colour, from Simple Icons (CC0), like the two marks below. */
const CLAUDE_ORANGE = "#D97757";
const CLAUDE_MARK =
  "m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z";
const CLAUDE_CODE_MARK =
  "M21 10.5h3v3h-3v3h-1.5v3H18v-3h-1.5v3H15v-3H9v3H7.5v-3H6v3H4.5v-3H3v-3H0v-3h3v-6h18Zm-15 0h1.5v-3H6Zm10.5 0H18v-3h-1.5z";

/**
 * The agents whose steps in SKILL.md have been checked (W20). Add one here only after its steps in
 * `app/SKILL.md/route.ts` are checked against that agent's own docs.
 */
const AGENTS = [
  { name: "Claude", mark: CLAUDE_MARK, fill: "#fff", background: CLAUDE_ORANGE },
  { name: "Claude Code", mark: CLAUDE_CODE_MARK, fill: CLAUDE_ORANGE, background: "#fff" },
] as const;

/** The one prompt, the same for every agent (W17). */
export function agentPrompt(host: string = publicHost()): string {
  return `Set up online booking for my business: ${host}/SKILL.md`;
}

/**
 * Under the hero's sign-up button: the agents that the prompt is checked with, the prompt, and a button that copies
 * it. An agent that reads the prompt fetches SKILL.md, which walks the owner through connecting it (W17 to W20).
 */
export function AgentPill({ className }: { className?: string }) {
  const prompt = agentPrompt();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    if (await copyText(prompt)) setCopied(true);
    else toast.error(t.copyFailed);
  }

  return (
    <div
      className={cn(
        "flex h-[3.25rem] w-full max-w-[30rem] items-center gap-2.5 rounded-full border border-border bg-white py-1.5 pr-1.5 pl-2 shadow-[0_6px_24px_-8px_rgb(15_23_42/0.18)]",
        className,
      )}
    >
      <span role="img" aria-label={AGENTS.map((agent) => agent.name).join(t.and)} className="flex shrink-0">
        {AGENTS.map((agent, index) => (
          <span
            key={agent.name}
            className={cn(
              "flex size-8 items-center justify-center rounded-full ring-2 ring-white",
              index > 0 && "-ml-2.5",
            )}
            style={{ background: agent.background, boxShadow: "inset 0 0 0 1px rgb(15 23 42 / 0.08)" }}
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-4.5" fill={agent.fill}>
              <path d={agent.mark} />
            </svg>
          </span>
        ))}
      </span>
      <code className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,black_80%,transparent)] [font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-[0.8125rem] whitespace-nowrap text-foreground/80">
        {prompt}
      </code>
      <button
        type="button"
        onClick={copy}
        className="focus-ring h-10 min-w-[7.5rem] shrink-0 rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/85"
      >
        <span aria-live="polite">{copied ? t.copied : t.copy}</span>
      </button>
    </div>
  );
}
