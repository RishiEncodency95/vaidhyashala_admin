import type { HomeBanner } from "@/lib/home2Api";

/* Shared by the Home Banners list and form */

/**
 * Longest text that still fits the Home hero design: the website's own banner text plus a few
 * characters (a title line over its limit wraps onto an extra line). Same limits as the backend
 * (backend/src/modules/home2/home2.schema.ts → BANNER_LIMITS).
 */
export const BANNER_LIMITS = {
  eyebrow: 40,
  titleLine1: 15,
  titleLine2: 16,
  titleHighlight: 14,
  subtitle: 100,
  primaryButtonLabel: 24,
  secondaryButtonLabel: 22,
} as const;

export const BANNER_FIELD_NAMES: Record<keyof typeof BANNER_LIMITS, string> = {
  eyebrow: "Eyebrow",
  titleLine1: "Title line 1",
  titleLine2: "Title line 2",
  titleHighlight: "Title highlight",
  subtitle: "Subtitle",
  primaryButtonLabel: "First button text",
  secondaryButtonLabel: "Second button text",
};

export type BannerStatus = "live" | "scheduled" | "expired" | "off";

/** Where a banner stands at `now`: what the website does with it */
export function bannerStatus(b: Pick<HomeBanner, "isActive" | "startAt" | "endAt">, now: number): BannerStatus {
  if (!b.isActive) return "off";
  if (b.endAt && new Date(b.endAt).getTime() <= now) return "expired";
  if (b.startAt && new Date(b.startAt).getTime() > now) return "scheduled";
  return "live";
}

export const STATUS_STYLE: Record<BannerStatus, { label: string; className: string; hint: string }> = {
  live: {
    label: "Live",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    hint: "Showing on the website now",
  },
  scheduled: {
    label: "Scheduled",
    className: "border-sky-200 bg-sky-50 text-sky-700",
    hint: "Will start showing at its start date",
  },
  expired: {
    label: "Ended",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    hint: "Its end date has passed, so it no longer shows",
  },
  off: {
    label: "Off",
    className: "border-red-200 bg-red-50 text-red-600",
    hint: "Switched off: not shown on the website",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO date → value of an <input type="datetime-local"> (the admin's own time zone) */
export function isoToLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value → ISO date for the API (empty = no limit) */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** The words on a banner. All optional: a banner without any shows only its picture. */
export const BANNER_TEXT_FIELDS = [
  "eyebrow",
  "titleLine1",
  "titleLine2",
  "titleHighlight",
  "subtitle",
  "primaryButtonLabel",
  "secondaryButtonLabel",
] as const;

export const bannerHasText = (b: Partial<Record<(typeof BANNER_TEXT_FIELDS)[number], string>>) =>
  BANNER_TEXT_FIELDS.some((field) => (b[field] ?? "").trim() !== "");

/** Name for lists: the title, else the image description, else what kind of banner it is */
export const bannerTitle = (b: Partial<Record<(typeof BANNER_TEXT_FIELDS)[number] | "imageAlt", string>>) =>
  [b.titleLine1, b.titleLine2, b.titleHighlight].filter(Boolean).join(" ") ||
  b.imageAlt?.trim() ||
  (bannerHasText(b) ? "Untitled banner" : "Image-only banner");

/** An empty primary link, or "#consultation", opens the website's consultation form */
export const opensConsultation = (link: string) => {
  const value = (link || "").trim();
  return !value || /^(\/|\/home)?#consultation$/i.test(value);
};

/** The website's own banner picture (shown when a banner has no image) */
export const DEFAULT_BANNER_IMAGE = "/home/hm0.webp";
