/**
 * Zod schemas mirroring the backend site-plan validator (§15.3–15.4): the same fields, enums and
 * length limits, strict objects (unknown fields are errors). Editor forms validate with these, so
 * owners see problems before saving; the server remains the authority (e.g. contrast, URLs).
 */
import * as z from "zod";
import type {
  AboutContent,
  ContactContent,
  CtaContent,
  FaqContent,
  GalleryContent,
  HeroContent,
  HoursContent,
  ServicesContent,
  SiteImage,
  SitePalette,
  SiteSeo,
  TeamContent,
  TestimonialsContent,
} from "@/lib/api/types";
import { contrastRatio, INK, normalizeHex, WHITE } from "@/lib/theme/color";
import { websiteErrors } from "@/lib/copy/website";

export const LIMITS = {
  eyebrow: 60,
  headline: 90,
  subheadline: 240,
  ctaLabel: 30,
  heading: 80,
  intro: 300,
  aboutBody: 1500,
  highlight: 60,
  highlights: 4,
  bio: 400,
  members: 24,
  galleryImages: 12,
  quote: 400,
  author: 60,
  detail: 60,
  testimonials: 8,
  question: 140,
  answer: 600,
  faqItems: 12,
  note: 200,
  ctaBody: 240,
  contactBody: 300,
  alt: 140,
  seoTitle: 70,
  seoDescription: 160,
  sections: 16,
} as const;

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, websiteErrors.tooLong(max))
    .refine((v) => !CONTROL.test(v), websiteErrors.oddLetters);
const required = (max: number) => text(max).min(1, websiteErrors.empty);
/** Optional text: empty string becomes null (the API stores null). */
const optional = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), text(max).nullable());

const patternSchema = z.enum(["aurora", "mesh", "waves", "grid", "dots", "rays"]);
const heroVariantSchema = z.enum(["split", "cover", "minimal"]);

const httpUrl = z
  .string()
  .max(600)
  .refine((v) => /^https?:\/\/\S+$/.test(v), websiteErrors.link);

export const siteImageSchema: z.ZodType<SiteImage> = z
  .strictObject({
    kind: z.enum(["upload", "stock", "generated"]),
    url: httpUrl.nullable(),
    alt: text(LIMITS.alt),
    pattern: patternSchema.nullable(),
    attribution: z.strictObject({ name: required(100), url: httpUrl }).nullable(),
  })
  .superRefine((img, ctx) => {
    if (img.kind === "generated" && !img.pattern)
      ctx.addIssue({ code: "custom", path: ["pattern"], message: websiteErrors.background });
    if (img.kind !== "generated" && !img.url)
      ctx.addIssue({ code: "custom", path: ["url"], message: websiteErrors.noPhoto });
    if (img.kind === "stock") {
      if (!img.url?.startsWith("https://images.unsplash.com/"))
        ctx.addIssue({ code: "custom", path: ["url"], message: websiteErrors.notUnsplash });
      if (!img.attribution)
        ctx.addIssue({ code: "custom", path: ["attribution"], message: websiteErrors.noCredit });
    }
  });

export const heroSchema: z.ZodType<HeroContent> = z.strictObject({
  variant: heroVariantSchema,
  eyebrow: optional(LIMITS.eyebrow),
  headline: required(LIMITS.headline),
  subheadline: optional(LIMITS.subheadline),
  ctaLabel: optional(LIMITS.ctaLabel),
  image: siteImageSchema.nullable(),
});

export const servicesSchema: z.ZodType<ServicesContent> = z.strictObject({
  heading: required(LIMITS.heading),
  intro: optional(LIMITS.intro),
  serviceIds: z.array(z.string()),
  showPrices: z.boolean(),
  showDurations: z.boolean(),
});

export const teamSchema: z.ZodType<TeamContent> = z.strictObject({
  heading: required(LIMITS.heading),
  intro: optional(LIMITS.intro),
  members: z
    .array(
      z.strictObject({
        resourceId: z.string().min(1),
        bio: optional(LIMITS.bio),
        photo: siteImageSchema.nullable(),
      }),
    )
    .max(LIMITS.members),
});

export const aboutSchema: z.ZodType<AboutContent> = z.strictObject({
  heading: required(LIMITS.heading),
  body: required(LIMITS.aboutBody),
  highlights: z
    .array(required(LIMITS.highlight))
    .max(LIMITS.highlights, websiteErrors.tooManyHighlights(LIMITS.highlights)),
  image: siteImageSchema.nullable(),
});

export const gallerySchema: z.ZodType<GalleryContent> = z.strictObject({
  heading: optional(LIMITS.heading),
  images: z
    .array(siteImageSchema)
    .max(LIMITS.galleryImages, websiteErrors.tooManyPhotos(LIMITS.galleryImages)),
});

export const testimonialsSchema: z.ZodType<TestimonialsContent> = z.strictObject({
  heading: required(LIMITS.heading),
  items: z
    .array(
      z.strictObject({
        quote: required(LIMITS.quote),
        author: required(LIMITS.author),
        detail: optional(LIMITS.detail),
      }),
    )
    .max(LIMITS.testimonials, websiteErrors.tooManyReviews(LIMITS.testimonials)),
});

export const faqSchema: z.ZodType<FaqContent> = z.strictObject({
  heading: required(LIMITS.heading),
  items: z
    .array(
      z.strictObject({
        question: required(LIMITS.question),
        answer: required(LIMITS.answer),
      }),
    )
    .max(LIMITS.faqItems, websiteErrors.tooManyQuestions(LIMITS.faqItems)),
});

export const hoursSchema: z.ZodType<HoursContent> = z.strictObject({
  heading: required(LIMITS.heading),
  note: optional(LIMITS.note),
  showAddress: z.boolean(),
  showMapLink: z.boolean(),
});

export const ctaSchema: z.ZodType<CtaContent> = z.strictObject({
  headline: required(LIMITS.headline),
  body: optional(LIMITS.ctaBody),
  buttonLabel: required(LIMITS.ctaLabel),
});

export const contactSchema: z.ZodType<ContactContent> = z.strictObject({
  heading: required(LIMITS.heading),
  body: optional(LIMITS.contactBody),
  showPhone: z.boolean(),
  showEmail: z.boolean(),
  showAddress: z.boolean(),
});

/** Palette rules (port of the backend check): primary ≥ 3:1 on white and a readable text colour. */
export function paletteProblem(color: string | null | undefined, role: "primary" | "accent"): string | null {
  const hex = normalizeHex(color);
  if (!hex) return role === "primary" ? websiteErrors.colour : null;
  const onWhite = contrastRatio(hex, WHITE);
  if (onWhite < 3) {
    return websiteErrors.tooLight;
  }
  if (role === "primary" && Math.max(onWhite, contrastRatio(hex, INK)) < 4.5) {
    return websiteErrors.hardToRead;
  }
  return null;
}

export const paletteSchema: z.ZodType<SitePalette> = z
  .strictObject({ primaryColor: z.string(), accent: z.string().nullable() })
  .superRefine((p, ctx) => {
    const primary = paletteProblem(p.primaryColor, "primary");
    if (primary) ctx.addIssue({ code: "custom", path: ["primaryColor"], message: primary });
    const accent = paletteProblem(p.accent, "accent");
    if (accent) ctx.addIssue({ code: "custom", path: ["accent"], message: accent });
  });

export const seoSchema: z.ZodType<SiteSeo> = z.strictObject({
  title: optional(LIMITS.seoTitle),
  description: optional(LIMITS.seoDescription),
});
