"use client";

import { useMemo, useState } from "react";
import { AppLink } from "@/components/ui/app-link";
import { useRouter } from "next/navigation";
import { Search, UserPlus, Users } from "lucide-react";
import type { Customer } from "@/lib/api/types";
import { useCreateCustomer, useCustomerGroups, useInfiniteCustomers } from "@/lib/api/hooks";
import { useCurrentBusiness, usePermissions } from "@/lib/business/business-context";
import { customersList as words } from "@/lib/copy/dashboard";
import { controls } from "@/lib/copy/shared";
import { useVocabulary } from "@/lib/vocabulary";
import { ErrorState } from "@/components/common/feedback";
import { PageContainer } from "@/components/ui/page-container";
import { dashboardHref } from "@/components/shells/dashboard-nav";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { InfiniteFooter } from "@/components/ui/infinite-footer";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchInput, useDebouncedSearch } from "@/components/ui/search-input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useFmt } from "../common";
import { CustomerForm } from "./customer-form";

const NO_CUSTOMERS: Customer[] = [];

export function CustomersList() {
  const business = useCurrentBusiness();
  const perms = usePermissions();
  const { v } = useVocabulary();
  const fmt = useFmt();
  const router = useRouter();
  const search = useDebouncedSearch();
  const q = search.query;
  const customers = useInfiniteCustomers(business.id, { q: q || undefined, limit: 50 });
  const groups = useCustomerGroups(business.id);
  const groupName = useMemo(() => new Map((groups.data ?? []).map((g) => [g.id, g.name])), [groups.data]);
  const items = customers.data ?? NO_CUSTOMERS;
  // A column of dashes says nothing: it appears once someone is in a group.
  const showGroup = items.some((c) => c.groupId && groupName.has(c.groupId));
  const [adding, setAdding] = useState(false);
  const create = useCreateCustomer(business.id);

  const href = (c: Customer) => dashboardHref(business.slug, `customers/${c.id}`);

  return (
    <PageContainer size="wide">
      <PageHeader
        title={v("customers", { title: true })}
        description={perms.manageSettings ? words.body(business.name) : words.bodyStaff}
        actions={
          <ActionButton
            variant="primary"
            onClick={() => setAdding(true)}
            icon={<UserPlus />}
            label={words.add(v("customer"))}
            collapse={false}
          />
        }
      />
      <div className="pb-4">
        <SearchInput
          placeholder={words.searchPlaceholder}
          value={search.text}
          onValueChange={search.setText}
          className="sm:w-80"
          aria-label={words.searchLabel(v("customers"))}
        />
      </div>

      {customers.isError ? (
        <ErrorState headingLevel={2} error={customers.error} onRetry={() => customers.refetch()} />
      ) : !customers.isPending && items.length === 0 ? (
        <div>
          {q ? (
            <EmptyState
              headingLevel={2}
              icon={<Search />}
              title={words.noMatch.title(v("customers"), q)}
              description={words.noMatch.body}
              action={
                <Button variant="secondary" onClick={() => search.setText("")}>
                  {controls.clearSearch}
                </Button>
              }
            />
          ) : (
            <EmptyState
              headingLevel={2}
              icon={<Users />}
              title={words.empty.title(v("customers"))}
              description={words.empty.body(v("customers", { title: true }), v("booking"))}
              action={
                <Button variant="primary" onClick={() => setAdding(true)}>
                  <UserPlus /> {words.add(v("customer"))}
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <div className="border-y border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{words.table.name}</TableHead>
                <TableHead className="hidden md:table-cell">{words.table.contact}</TableHead>
                {showGroup && <TableHead className="hidden lg:table-cell">{words.table.group}</TableHead>}
                <TableHead align="right">{v("bookings", { title: true })}</TableHead>
                <TableHead className="hidden sm:table-cell">{words.table.lastVisit}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.isPending
                ? Array.from({ length: 8 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Skeleton className="size-8 rounded-full" />
                          <Skeleton className="h-4 w-32" />
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Skeleton className="h-4 w-44" />
                      </TableCell>
                      {showGroup && (
                        <TableCell className="hidden lg:table-cell">
                          <Skeleton className="h-4 w-20" />
                        </TableCell>
                      )}
                      <TableCell align="right">
                        <Skeleton className="ml-auto h-4 w-6" />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    </TableRow>
                  ))
                : items.map((c) => (
                    <TableRow key={c.id} interactive onClick={() => router.push(href(c))}>
                      {/* Phones: the name column takes what's left, and every row keeps one shape: the name and
                          badge on a line, the contact on another, cut short rather than wrapped. */}
                      <TableCell className="max-md:w-full max-md:max-w-0">
                        <AppLink
                          href={href(c)}
                          className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none pointer-coarse:min-h-11"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Avatar name={c.name} size="md" />
                          <span className="flex min-w-0 flex-col">
                            <span className="flex min-w-0 items-center gap-x-2 font-medium">
                              <span className="truncate">{c.name}</span>
                              {c.hasAccount && (
                                <Badge tone="brand" className="h-5 shrink-0 max-md:hidden">
                                  {words.table.hasAccount}
                                </Badge>
                              )}
                            </span>
                            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground md:hidden">
                              <span className="truncate">{c.email ?? c.phone ?? ""}</span>
                              {c.hasAccount && (
                                <Badge tone="brand" className="h-4.5 shrink-0">
                                  {words.table.hasAccount}
                                </Badge>
                              )}
                            </span>
                          </span>
                        </AppLink>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex flex-col text-sm">
                          <span className="max-w-64 truncate">
                            {c.email ?? <span className="text-subtle-foreground">{words.table.noEmail}</span>}
                          </span>
                          {c.phone && <span className="tnum text-xs text-muted-foreground">{c.phone}</span>}
                        </div>
                      </TableCell>
                      {showGroup && (
                        <TableCell className="hidden lg:table-cell">
                          {c.groupId && groupName.get(c.groupId) ? (
                            <Badge>{groupName.get(c.groupId)}</Badge>
                          ) : (
                            <span className="text-subtle-foreground">—</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell align="right">{c.bookingCount}</TableCell>
                      <TableCell className="hidden text-muted-foreground sm:table-cell">
                        {c.lastBookingAt ? fmt.day(c.lastBookingAt) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
          <InfiniteFooter
            paging={customers}
            rootMargin="300px"
            endLabel={
              items.length > 0 ? `${items.length} ${v("customer", { count: items.length })}` : undefined
            }
            className="h-10 border-t border-border-subtle"
          />
        </div>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>{words.addDialog.title(v("customer"))}</DialogTitle>
            <DialogDescription>{words.addDialog.body}</DialogDescription>
          </DialogHeader>
          <DialogBody className="pb-5">
            {adding && (
              <CustomerForm
                submitLabel={words.add(v("customer"))}
                footer={
                  <Button variant="secondary" onClick={() => setAdding(false)}>
                    {controls.cancel}
                  </Button>
                }
                onSubmit={async (input) => {
                  const c = await create.mutateAsync(input);
                  toast.success(words.addDialog.done(c.name));
                  setAdding(false);
                  router.push(href(c));
                }}
              />
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
