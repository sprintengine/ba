import type { Metadata } from "next";
import { assistantMarketed } from "@/lib/assistant/flag";
import { businessAiHelp as words } from "@/lib/copy/help";
import {
  AI_HELP_PATH,
  BUSINESS_AI_HELP_PATH,
  BUSINESS_MCP_PATH,
  businessAgentsLive,
  CONNECTED_APPS_PATH,
  OAUTH_METADATA_PATH,
} from "@/lib/oauth/app-url";
import { HelpArticle, HelpNote, type HelpSection } from "@/components/oauth/help-article";
import { HelpList, HelpText } from "@/components/oauth/help-text";
import {
  chatgptSection,
  claudeSection,
  otherAssistantsSection,
} from "@/components/oauth/help-vendor-sections";
import { ServerUrlField } from "@/components/oauth/server-url-field";

export const metadata: Metadata = {
  // Not indexed until the business server is switched on (it answers 404 meanwhile).
  ...(businessAgentsLive() ? {} : { robots: { index: false, follow: true } }),
  title: words.title,
  description: words.metaDescription,
  alternates: { canonical: BUSINESS_AI_HELP_PATH },
};

const SECTIONS: HelpSection[] = [
  {
    id: "what-it-does",
    title: words.whatItDoes.title,
    body: (
      <>
        <HelpList items={words.whatItDoes.list} />
        <p>{words.whatItDoes.role}</p>
      </>
    ),
  },
  {
    id: "server-url",
    title: words.address.title,
    body: (
      <>
        <p>{words.address.body}</p>
        <ServerUrlField path={BUSINESS_MCP_PATH} label={words.address.label} className="mt-4" />
        <p>{words.address.after}</p>
        <HelpNote>
          <HelpText text={words.address.customerNote(AI_HELP_PATH)} />
        </HelpNote>
      </>
    ),
  },
  claudeSection,
  chatgptSection,
  otherAssistantsSection,
  {
    id: "you-confirm",
    title: words.approve.title,
    body: (
      <>
        <p>{words.approve.intro}</p>
        <HelpList numbered items={words.approve.steps} />
        <p>{words.approve.waiting}</p>
        <p>{words.approve.inChat}</p>
      </>
    ),
  },
  {
    id: "stay-in-control",
    title: words.control.title,
    body: (
      <ul>
        <li>{words.control.trust}</li>
        <li>
          <HelpText text={words.control.whoCanUse} />
          <DashboardAssistantNote />
        </li>
        <li>{words.control.record}</li>
        <li>
          <HelpText text={words.control.disconnect(CONNECTED_APPS_PATH)} />
        </li>
        <li>{words.control.customerText}</li>
      </ul>
    ),
  },
  {
    id: "developers",
    title: words.developers.title,
    body: (
      <p>
        <HelpText text={words.developers.body(OAUTH_METADATA_PATH)} />
      </p>
    ),
  },
];

/** Turning agents off leaves Bo running: only worth saying where Bo is offered (read when the page renders). */
function DashboardAssistantNote() {
  return assistantMarketed() ? ` ${words.control.ownAssistant}` : null;
}

export default function BusinessAgentsHelpPage() {
  return <HelpArticle title={words.title} lead={words.lead} sections={SECTIONS} />;
}
