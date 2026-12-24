"use client";

/**
 * Section editor registry (the editing part of the section registry; see lib/site/sections.ts for
 * schema/defaults and components/site/section-renderers.tsx for renderers). Typed over every
 * section type: a new type fails to compile until it has a form and an icon.
 */
import type { ComponentType } from "react";
import {
  CalendarCheck2,
  Clock3,
  HelpCircle,
  Images,
  LayoutTemplate,
  Megaphone,
  MessageSquareQuote,
  Phone,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { SiteSectionOf, SiteSectionType } from "@/lib/api/types";
import { sectionsTab } from "@/lib/copy/website";
import { AboutForm } from "./forms/about-form";
import { ContactForm } from "./forms/contact-form";
import { CtaForm } from "./forms/cta-form";
import { FaqForm } from "./forms/faq-form";
import { GalleryForm } from "./forms/gallery-form";
import { HeroForm } from "./forms/hero-form";
import { HoursForm } from "./forms/hours-form";
import { ServicesForm } from "./forms/services-form";
import { TeamForm } from "./forms/team-form";
import { TestimonialsForm } from "./forms/testimonials-form";

type SectionEditor<T extends SiteSectionType> = {
  icon: LucideIcon;
  Form: ComponentType<{ section: SiteSectionOf<T> }>;
  /** One-line summary of the content for the section list. */
  summary: (section: SiteSectionOf<T>) => string | null;
};

const SECTION_EDITORS: { [T in SiteSectionType]: SectionEditor<T> } = {
  hero: { icon: LayoutTemplate, Form: HeroForm, summary: (s) => s.content.headline },
  services: {
    icon: Sparkles,
    Form: ServicesForm,
    summary: (s) =>
      s.content.serviceIds.length
        ? sectionsTab.services(s.content.serviceIds.length)
        : sectionsTab.allServices,
  },
  team: {
    icon: UserRound,
    Form: TeamForm,
    summary: (s) =>
      s.content.members.length ? sectionsTab.people(s.content.members.length) : sectionsTab.everyone,
  },
  about: { icon: CalendarCheck2, Form: AboutForm, summary: (s) => s.content.heading },
  gallery: { icon: Images, Form: GalleryForm, summary: (s) => sectionsTab.photos(s.content.images.length) },
  testimonials: {
    icon: MessageSquareQuote,
    Form: TestimonialsForm,
    summary: (s) => sectionsTab.reviews(s.content.items.length),
  },
  faq: { icon: HelpCircle, Form: FaqForm, summary: (s) => sectionsTab.questions(s.content.items.length) },
  hours: { icon: Clock3, Form: HoursForm, summary: (s) => s.content.heading },
  cta: { icon: Megaphone, Form: CtaForm, summary: (s) => s.content.headline },
  contact: { icon: Phone, Form: ContactForm, summary: (s) => s.content.heading },
};

export function editorFor<T extends SiteSectionType>(type: T): SectionEditor<T> {
  return SECTION_EDITORS[type];
}
