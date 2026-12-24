import type { Metadata } from "next";
import { customerAiHelp as words } from "@/lib/copy/help";
import {
  AI_HELP_PATH,
  BUSINESS_AI_HELP_PATH,
  businessAgentsLive,
  CONNECTED_APPS_PATH,
  MCP_PATH,
  OAUTH_METADATA_PATH,
  PUBLIC_MCP_PATH,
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
  title: words.title,
  description: words.metaDescription,
  alternates: { canonical: AI_HELP_PATH },
};

const SECTIONS: HelpSection[] = [
  {
    id: "what-it-does",
    title: words.whatItDoes.title,
    body: <HelpList items={words.whatItDoes.list} />,
  },
  {
    id: "server-url",
    title: words.address.title,
    body: (
      <>
        <p>{words.address.body}</p>
        <ServerUrlField path={MCP_PATH} label={words.address.label} className="mt-4" />
        <BusinessAgentsNote />
      </>
    ),
  },
  claudeSection,
  chatgptSection,
  otherAssistantsSection,
  {
    id: "you-approve",
    title: words.approve.title,
    body: (
      <>
        <p>{words.approve.intro}</p>
        <HelpList numbered items={words.approve.steps} />
        <p>
          <HelpText text={words.approve.after("/my/approvals")} />
        </p>
        <p>
          <HelpText text={words.approve.inChat(CONNECTED_APPS_PATH)} />
        </p>
      </>
    ),
  },
  {
    id: "stay-in-control",
    title: words.control.title,
    body: <HelpList items={words.control.list(CONNECTED_APPS_PATH)} />,
  },
  {
    id: "developers",
    title: words.developers.title,
    body: (
      <>
        <p>{words.developers.readOnly}</p>
        <ServerUrlField path={PUBLIC_MCP_PATH} label={words.developers.readOnlyLabel} className="mt-4" />
        <p>
          <HelpText text={words.developers.signedIn(OAUTH_METADATA_PATH)} />
        </p>
      </>
    ),
  },
];

/** Points business members to their own guide, once the business server is live. */
function BusinessAgentsNote() {
  if (!businessAgentsLive()) return null;
  return (
    <HelpNote>
      <HelpText text={words.address.businessNote(BUSINESS_AI_HELP_PATH)} />
    </HelpNote>
  );
}

export default function AiAssistantHelpPage() {
  return <HelpArticle title={words.title} lead={words.lead} sections={SECTIONS} />;
}
