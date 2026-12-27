"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { CalendarPlus, Download } from "lucide-react";
import { ErrorState } from "@/components/common/feedback";
import { ActionButton } from "@/components/ui/action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExamplePreview } from "@/components/ui/example-preview";
import { Field } from "@/components/ui/field";
import { FormDialog } from "@/components/ui/form-dialog";
import { FormField } from "@/components/ui/form";
import { InfiniteFooter } from "@/components/ui/infinite-footer";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { PageHeader } from "@/components/ui/page-header";
import { NotSet, PropertyList, PropertyRow } from "@/components/ui/property-list";
import { ResponsivePanel } from "@/components/ui/responsive-panel";
import { SearchInput } from "@/components/ui/search-input";
import { SwatchGroup } from "@/components/ui/swatch-group";
import { Demo, Section, Specimen } from "./section";

const LOADING = { hasNextPage: true, isFetchingNextPage: true, fetchNextPage: async () => {} };
const LOADED = { hasNextPage: false, isFetchingNextPage: false, fetchNextPage: async () => {} };

export function PatternsSection() {
  const [search, setSearch] = useState("Alex");
  const [minutes, setMinutes] = useState<number | null>(45);
  const [colour, setColour] = useState("#0e7c70");
  const [panel, setPanel] = useState(false);
  return (
    <Section
      id="patterns"
      title="Patterns"
      description="What pages are built from: headers, facts, notices, meters, list ends, errors, form dialogs and panels."
    >
      <div className="flex flex-col gap-8">
        <Specimen component="page-header">
          <PageHeader
            title="Customers"
            description="Everyone who has booked with you."
            back={{ href: "#patterns", label: "Today" }}
            actions={
              <>
                <Button variant="secondary">Export</Button>
                <Button variant="primary">Add customer</Button>
              </>
            }
          />
        </Specimen>
        <Demo
          component="action-button"
          label="ActionButton: a glyph alone where there is no room for the words"
        >
          <ActionButton icon={<CalendarPlus />} label="New booking" variant="primary" />
          <ActionButton icon={<Download />} label="Export" variant="secondary" />
        </Demo>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Specimen component="search-input">
              <SearchInput
                value={search}
                onValueChange={setSearch}
                placeholder="Search customers"
                aria-label="Search customers"
              />
            </Specimen>
            <Specimen component="number-input">
              <Field label="Duration" help="How long the appointment takes.">
                <NumberInput value={minutes} onValueChange={setMinutes} min={5} max={480} unit="min" />
              </Field>
            </Specimen>
            <Specimen component="swatch-group">
              <SwatchGroup
                aria-label="Calendar colour"
                value={colour}
                onValueChange={setColour}
                swatches={["#0e7c70", "#1d4ed8", "#7c3aed", "#be185d", "#b45309"]}
              />
            </Specimen>
          </div>
          <Specimen component="property-list">
            <PropertyList>
              <PropertyRow label="Email">alex@example.test</PropertyRow>
              <PropertyRow label="Phone">+353 87 555 0100</PropertyRow>
              <PropertyRow label="Notes">
                <NotSet />
              </PropertyRow>
            </PropertyList>
          </Specimen>
        </div>
        <Specimen component="example-preview" className="pt-3">
          <ExamplePreview>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 text-sm">
              <span className="font-medium">Members</span>
              <Badge tone="success">Own hours</Badge>
            </div>
          </ExamplePreview>
        </Specimen>
        <Specimen component="infinite-footer" className="grid gap-4 md:grid-cols-2">
          <InfiniteFooter paging={LOADING} className="h-10" />
          <InfiniteFooter paging={LOADED} endLabel="120 customers" className="h-10" />
        </Specimen>
        <Specimen component="error-state">
          <ErrorState error={new Error("We couldn't load your bookings.")} onRetry={() => {}} />
        </Specimen>
        <Demo label="Form dialog and responsive panel">
          <FormDialogDemo />
          <Button onClick={() => setPanel(true)}>Open panel</Button>
        </Demo>
      </div>
      <ResponsivePanel
        open={panel}
        onOpenChange={setPanel}
        title="Alex Morgan"
        description="Thu 1 Oct, 09:00"
        footer={<Button variant="primary">Change time</Button>}
      >
        <PropertyList>
          <PropertyRow label="Service">Initial assessment</PropertyRow>
          <PropertyRow label="With">Sam Rivers</PropertyRow>
        </PropertyList>
      </ResponsivePanel>
    </Section>
  );
}

function FormDialogDemo() {
  const [open, setOpen] = useState(false);
  const form = useForm({ defaultValues: { name: "" } });
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open form dialog</Button>
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        form={form}
        onSubmit={() => setOpen(false)}
        title="New group"
        description="Customers in a group can have their own prices and times."
        submitLabel="Add group"
      >
        <FormField name="name" label="Name" required>
          {(field) => <Input placeholder="Members" {...field} />}
        </FormField>
      </FormDialog>
    </>
  );
}
