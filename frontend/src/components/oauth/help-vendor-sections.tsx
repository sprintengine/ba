import { connectSteps } from "@/lib/copy/help";
import { HelpNote, type HelpSection } from "./help-article";
import { HelpList, HelpText } from "./help-text";

const { claude, chatgpt, other } = connectSteps;

export const claudeSection: HelpSection = {
  id: "claude",
  title: claude.title,
  body: (
    <>
      <p>{claude.intro}</p>
      {[claude.personal, claude.team].map((plan) => (
        <div key={plan.title}>
          <h3>{plan.title}</h3>
          <p>{plan.note}</p>
          <HelpList numbered buttons items={plan.steps} />
        </div>
      ))}
      <h3>{claude.use.title}</h3>
      <p>
        <HelpText buttons text={claude.use.body} />
      </p>
      <HelpNote>
        <HelpText text={claude.note} />
      </HelpNote>
    </>
  ),
};

export const chatgptSection: HelpSection = {
  id: "chatgpt",
  title: chatgpt.title,
  body: (
    <>
      <p>{chatgpt.intro}</p>
      <HelpList numbered buttons items={chatgpt.steps} />
      <HelpNote tone="warning">
        <HelpText text={chatgpt.note} />
      </HelpNote>
    </>
  ),
};

export const otherAssistantsSection: HelpSection = {
  id: "other-assistants",
  title: other.title,
  body: (
    <>
      <p>{other.body}</p>
      <HelpList numbered buttons items={other.steps} />
    </>
  ),
};
