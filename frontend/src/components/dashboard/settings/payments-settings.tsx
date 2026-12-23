"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, ExternalLink, KeyRound, Sparkles } from "lucide-react";
import { errorMessage } from "@/lib/api/client";
import {
  useCompleteConnectExisting,
  useConnectExistingPayments,
  useConnectPayments,
  useDisconnectPayments,
  usePaymentsStatus,
} from "@/lib/api/hooks";
import type { PaymentsStatus } from "@/lib/api/types";
import { useBusinessContext, usePermissions } from "@/lib/business/business-context";
import { paymentSettings as copy } from "@/lib/copy/settings";
import {
  CONNECT_PATHS,
  connectMessage,
  connectReturn,
  disconnectWarning,
  type ConnectMessage,
} from "@/lib/payments/stripe-connect";
import { cn } from "@/lib/utils";
import { ErrorState } from "@/components/common/feedback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  currentPageUrl,
  SettingGroup,
  SettingRow,
  SettingsHeader,
  settingsStack,
  StatusLine,
} from "./settings-common";

const STRIPE_DASHBOARD = "https://dashboard.stripe.com";

type Path = "existing" | "create";

export function PaymentsSettings() {
  const { business } = useBusinessContext();
  const perms = usePermissions();
  const status = usePaymentsStatus(business.id);
  const connect = useConnectPayments(business.id);
  const connectExisting = useConnectExistingPayments(business.id);
  const disconnect = useDisconnectPayments(business.id);
  const { message: outcome, completing } = useConnectReturn(business.id, business.currency);
  const [starting, setStarting] = useState<Path | null>(null);
  const s = status.data;

  const start = async (path: Path) => {
    setStarting(path);
    try {
      const mutation = path === "existing" ? connectExisting : connect;
      const { url } = await mutation.mutateAsync({ returnUrl: currentPageUrl() });
      window.location.assign(url);
    } catch (err) {
      toast.error(errorMessage(err));
      setStarting(null);
    }
  };

  const doDisconnect = async () => {
    try {
      await disconnect.mutateAsync();
      toast.success(copy.disconnect.done);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <SettingsHeader segment="payments" />
      <div className={settingsStack}>
        {completing && (
          <Card variant="panel" role="status" className="rounded-2xl p-4.5">
            <StatusLine
              tone="info"
              icon={<Spinner />}
              title={copy.connecting.title}
              text={copy.connecting.body}
            />
          </Card>
        )}
        {outcome && (
          <Card
            variant="panel"
            role={outcome.tone === "error" ? "alert" : "status"}
            className="rounded-2xl p-4.5"
          >
            <StatusLine
              tone={outcome.tone === "success" ? "success" : "warning"}
              icon={outcome.tone === "success" ? <CircleCheck /> : <CircleAlert />}
              title={outcome.tone === "success" ? copy.result.connected : copy.result.notConnected}
              text={outcome.message}
            />
          </Card>
        )}
        {status.isError ? (
          <ErrorState error={status.error} onRetry={() => status.refetch()} />
        ) : status.isPending ? (
          <Skeleton className="h-44 rounded-2xl" />
        ) : s!.provider === "none" ? (
          <SettingGroup title={copy.notReady.title} description={copy.notReady.body}>
            <SettingRow label={copy.notReady.label} help={copy.notReady.help} />
          </SettingGroup>
        ) : s!.provider === "dev" ? (
          <SettingGroup title={copy.test.title} description={copy.test.body}>
            <SettingRow action label={copy.test.label} help={copy.test.help}>
              <Badge tone="info" dot>
                {copy.test.chip}
              </Badge>
            </SettingRow>
          </SettingGroup>
        ) : s!.connected ? (
          <ConnectedCard
            s={s!}
            canManage={perms.managePayments}
            businessName={business.name}
            updating={connect.isPending}
            onUpdate={() => void start("create")}
            disconnecting={disconnect.isPending}
            onDisconnect={doDisconnect}
          />
        ) : (
          <SettingGroup title={copy.connect.title} description={copy.connect.body}>
            <SettingRow
              action
              label={copy.connect.label}
              help={s!.canConnectExisting ? copy.connect.helpWithChoice : copy.connect.help}
            >
              <Badge dot>{copy.connect.chip}</Badge>
            </SettingRow>
            {!perms.managePayments ? (
              <SettingRow help={copy.connect.ownerOnly} />
            ) : s!.canConnectExisting ? (
              <SettingRow stacked>
                <div className="grid gap-3 sm:grid-cols-2">
                  <PathChoice
                    icon={<KeyRound />}
                    {...CONNECT_PATHS.existing}
                    loading={starting === "existing"}
                    disabled={starting !== null}
                    onClick={() => void start("existing")}
                  />
                  <PathChoice
                    icon={<Sparkles />}
                    {...CONNECT_PATHS.create}
                    loading={starting === "create"}
                    disabled={starting !== null}
                    onClick={() => void start("create")}
                  />
                </div>
              </SettingRow>
            ) : (
              <SettingRow action label={copy.connect.startLabel} help={copy.connect.startHelp}>
                <Button variant="primary" loading={connect.isPending} onClick={() => void start("create")}>
                  {copy.connect.start}
                </Button>
              </SettingRow>
            )}
          </SettingGroup>
        )}
        <SettingGroup title={copy.how.title}>
          <SettingRow label={copy.how.fee} help={copy.how.feeHelp} />
          <SettingRow label={copy.how.money} help={copy.how.moneyHelp} />
        </SettingGroup>
      </div>
    </>
  );
}

/**
 * Stripe's return to this page (`?stripe=complete|connect_error`), handled once: finishing the connection signed in, or
 * saying why it stopped. The query is then removed, so a reload doesn't repeat it.
 */
function useConnectReturn(businessId: string, currency: string) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const complete = useCompleteConnectExisting(businessId);
  // Read once: the query is removed below.
  const [back] = useState(() => connectReturn(new URLSearchParams(params.toString())));
  const [message, setMessage] = useState<ConnectMessage | null>(() =>
    back?.kind === "outcome" ? connectMessage(back.outcome, back.currency, currency) : null,
  );
  const handled = useRef(false);
  const { mutateAsync } = complete;
  useEffect(() => {
    if (params.has("stripe")) router.replace(pathname);
  }, [params, pathname, router]);
  useEffect(() => {
    if (handled.current || back?.kind !== "complete") return;
    handled.current = true;
    mutateAsync({ code: back.code, state: back.state }).then(
      (r) => setMessage(connectMessage(r.outcome, r.currency, currency)),
      (err: unknown) => setMessage({ tone: "error", message: errorMessage(err) }),
    );
  }, [back, currency, mutateAsync]);
  return { message, completing: complete.isPending };
}

function ConnectedCard({
  s,
  canManage,
  businessName,
  updating,
  onUpdate,
  disconnecting,
  onDisconnect,
}: {
  s: PaymentsStatus;
  canManage: boolean;
  businessName: string;
  updating: boolean;
  onUpdate: () => void;
  disconnecting: boolean;
  onDisconnect: () => Promise<void>;
}) {
  const oauth = s.connectMethod === "oauth";
  const account = s.accountName ?? s.accountId;
  const dashboardLink = (
    <Button asChild variant={s.chargesEnabled ? "secondary" : "primary"}>
      <a href={STRIPE_DASHBOARD} target="_blank" rel="noreferrer">
        {copy.account.open}
        <ExternalLink />
      </a>
    </Button>
  );
  return (
    <SettingGroup
      title={s.chargesEnabled ? copy.account.title : copy.connect.title}
      description={s.chargesEnabled ? copy.account.body : copy.connect.body}
    >
      {s.chargesEnabled ? (
        <SettingRow action label={copy.account.ready} help={copy.account.readyHelp}>
          <Badge tone="success" dot>
            {copy.account.readyChip}
          </Badge>
        </SettingRow>
      ) : (
        <SettingRow
          action
          label={copy.account.waiting}
          help={
            s.detailsSubmitted
              ? copy.account.waitingReview
              : oauth
                ? copy.account.waitingInStripe
                : copy.account.waitingSetup
          }
        >
          <Badge tone="warning" dot>
            {copy.account.waitingChip}
          </Badge>
        </SettingRow>
      )}
      {account && (
        <SettingRow action label={copy.account.name} help={oauth ? copy.account.nameHelp : undefined}>
          <span className="truncate text-sm">{account}</span>
        </SettingRow>
      )}
      {canManage ? (
        <>
          <SettingRow action label={copy.account.details} help={copy.account.detailsHelp}>
            {oauth ? (
              dashboardLink
            ) : (
              <Button
                variant={s.chargesEnabled ? "secondary" : "primary"}
                loading={updating}
                onClick={onUpdate}
              >
                {s.chargesEnabled ? copy.account.update : copy.account.finish}
              </Button>
            )}
          </SettingRow>
          <SettingRow action danger label={copy.disconnect.label} help={copy.disconnect.help}>
            <ConfirmDialog
              trigger={<Button variant="danger-ghost">{copy.disconnect.button}</Button>}
              title={copy.disconnect.confirmTitle}
              description={disconnectWarning(businessName, oauth)}
              confirmLabel={copy.disconnect.confirm}
              destructive
              loading={disconnecting}
              onConfirm={onDisconnect}
            />
          </SettingRow>
        </>
      ) : (
        !s.chargesEnabled && <SettingRow help={copy.connect.ownerOnly} />
      )}
    </SettingGroup>
  );
}

/** One way to connect: a large button with an icon, a title and what it involves. */
function PathChoice({
  icon,
  title,
  text,
  loading,
  disabled,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={loading || undefined}
      className={cn(
        "group flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-left shadow-xs transition-colors",
        "hover:border-border-strong hover:bg-accent",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-60 dark:bg-surface-raised",
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-soft-foreground [&_svg]:size-4.5">
        {loading ? <Spinner /> : icon}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">{text}</span>
      </span>
    </button>
  );
}
