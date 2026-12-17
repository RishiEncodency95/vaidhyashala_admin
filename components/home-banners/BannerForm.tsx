"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarClock, ExternalLink, Loader2, Save, X } from "lucide-react";
import Swal from "sweetalert2";
import { ApiRequestError } from "@/lib/api";
import { PUBLIC_SITE_URL } from "@/lib/cmsPages";
import { home2Api, type HomeBanner, type HomeBannerInput } from "@/lib/home2Api";
import { FieldLabel, ImageUploadField, TextInput, Textarea, Toggle } from "@/components/pages-cms/fields";
import BannerPreview from "./BannerPreview";
import SlideTimingField from "./SlideTimingField";
import {
  BANNER_FIELD_NAMES,
  BANNER_LIMITS,
  STATUS_STYLE,
  bannerHasText,
  bannerStatus,
  formatDateTime,
  isoToLocalInput,
  localInputToIso,
  opensConsultation,
} from "./bannerUtils";

/* Add / edit one banner (slide) of the website's Home page hero.
   Text limits match the backend (modules/home2/home2.schema.ts → bannerBody). */

interface FormValues {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  titleHighlight: string;
  subtitle: string;
  primaryButtonLabel: string;
  primaryButtonLink: string;
  secondaryButtonLabel: string;
  secondaryButtonLink: string;
  image: string;
  mobileImage: string;
  imageAlt: string;
  isActive: boolean;
  /** <input type="datetime-local"> values; empty = no limit */
  startAt: string;
  endAt: string;
}

// A new banner starts empty: only what the admin adds shows on the website
const BLANK: FormValues = {
  eyebrow: "",
  titleLine1: "",
  titleLine2: "",
  titleHighlight: "",
  subtitle: "",
  primaryButtonLabel: "",
  primaryButtonLink: "",
  secondaryButtonLabel: "",
  secondaryButtonLink: "",
  image: "",
  mobileImage: "",
  imageAlt: "",
  isActive: true,
  startAt: "",
  endAt: "",
};

const fromBanner = (b: HomeBanner): FormValues => ({
  eyebrow: b.eyebrow ?? "",
  titleLine1: b.titleLine1 ?? "",
  titleLine2: b.titleLine2 ?? "",
  titleHighlight: b.titleHighlight ?? "",
  subtitle: b.subtitle ?? "",
  primaryButtonLabel: b.primaryButtonLabel ?? "",
  primaryButtonLink: b.primaryButtonLink ?? "",
  secondaryButtonLabel: b.secondaryButtonLabel ?? "",
  secondaryButtonLink: b.secondaryButtonLink ?? "",
  image: b.image ?? "",
  mobileImage: b.mobileImage ?? "",
  imageAlt: b.imageAlt ?? "",
  isActive: b.isActive !== false,
  startAt: isoToLocalInput(b.startAt),
  endAt: isoToLocalInput(b.endAt),
});

/** Pages the buttons usually point to (one click fills the link) */
const LINK_SHORTCUTS = [
  { label: "Consultation form", value: "" },
  { label: "Treatments", value: "/treatments" },
  { label: "Panchakarma", value: "/panchakarma" },
  { label: "Products", value: "/products" },
  { label: "Contact", value: "/contact" },
  { label: "About", value: "/about" },
];

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2200,
  timerProgressBar: true,
  background: "#1e2433",
  color: "#e2e8f0",
});

const errorText = (err: unknown, fallback: string) =>
  err instanceof ApiRequestError || err instanceof Error ? err.message || fallback : fallback;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[8px] border border-[#e8e5df] bg-white">
      <div className="border-b border-[#f0f0ec] px-4 py-3">
        <h2 className="text-[14px] font-semibold text-[#23471d]">{title}</h2>
        {hint && <p className="mt-0.5 text-[11.5px] font-medium text-[#6c7587]">{hint}</p>}
      </div>
      <div className="space-y-4 px-4 py-4">{children}</div>
    </section>
  );
}

function Field({ label, required, help, children }: { label: string; required?: boolean; help?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
      {help && <p className="mt-1 text-[10.5px] font-medium text-[#8a93a3]">{help}</p>}
    </div>
  );
}

/** Red note under a field whose text is longer than its limit (banners saved before the limits) */
function OverLimit({ value, max }: { value: string; max: number }) {
  const over = value.trim().length - max;
  if (over <= 0) return null;
  return (
    <p className="mt-1 text-[10.5px] font-semibold text-red-600">
      {over} character{over === 1 ? "" : "s"} too long — shorten it to {max} or fewer.
    </p>
  );
}

function LinkShortcuts({ value, onPick, consultation }: { value: string; onPick: (v: string) => void; consultation: boolean }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {LINK_SHORTCUTS.filter((s) => consultation || s.value).map((s) => {
        const active = s.value ? value.trim() === s.value : opensConsultation(value);
        return (
          <button
            key={s.label}
            type="button"
            onClick={() => onPick(s.value)}
            className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold transition ${active ? "border-[#166b40] bg-[#f0fdf4] text-[#166b40]" : "border-[#e5e6e2] bg-white text-[#6c7587] hover:bg-slate-50"
              }`}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

function DateTimeField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="datetime-local"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[35px] min-w-[190px] flex-1 max-w-[240px] bg-white px-[10px] text-[12px] font-medium text-[#414b5e] shadow-[0_1px_3px_0_rgba(0,0,0,0.02),0_0_0_1px_rgba(27,31,35,0.15)] outline-none focus:shadow-[0_1px_3px_0_rgba(0,0,0,0.02),0_0_0_1px_rgba(143,169,142,1)]"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          className="inline-flex h-[35px] shrink-0 items-center gap-1 whitespace-nowrap border border-[#e5e6e2] bg-white px-2.5 text-[11px] font-semibold text-[#6c7587] hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" /> Clear
        </button>
      ) : (
        <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-[#8a93a3]">{placeholder}</span>
      )}
    </div>
  );
}

export default function BannerForm({ bannerId }: { bannerId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(bannerId);
  const [values, setValues] = useState<FormValues>(BLANK);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  // "Now" for the status badge; refreshed every minute
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!bannerId) return;
    let cancelled = false;
    home2Api
      .getBanner(bannerId)
      .then((banner) => !cancelled && setValues(fromBanner(banner)))
      .catch((err) => !cancelled && setLoadError(errorText(err, "Could not load the banner.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [bannerId]);

  const set = <K extends keyof FormValues>(key: K) => (value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const startIso = localInputToIso(values.startAt);
  const endIso = localInputToIso(values.endAt);
  const status = now === null ? null : bannerStatus({ isActive: values.isActive, startAt: startIso, endAt: endIso }, now);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const hasText = bannerHasText(values);
  const overLimitFields = (Object.entries(BANNER_LIMITS) as Array<[keyof typeof BANNER_LIMITS, number]>)
    .filter(([field, max]) => values[field].trim().length > max)
    .map(([field]) => BANNER_FIELD_NAMES[field]);

  const validate = (): string | null => {
    for (const [field, max] of Object.entries(BANNER_LIMITS) as Array<[keyof typeof BANNER_LIMITS, number]>) {
      const length = values[field].trim().length;
      if (length > max) {
        return `${BANNER_FIELD_NAMES[field]} is ${length} characters. Keep it within ${max} so the banner design stays the same.`;
      }
    }
    // The banner image is the only required field
    if (!values.image.trim()) return "Please upload the banner image. Everything else is optional.";
    if (values.startAt && !startIso) return "The start date is not valid.";
    if (values.endAt && !endIso) return "The end date is not valid.";
    if (startIso && endIso && new Date(endIso) <= new Date(startIso)) return "The end date must be after the start date.";
    return null;
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      Swal.fire({ title: "Please check the banner", text: problem, icon: "warning", confirmButtonColor: "#166b40" });
      return;
    }
    if (endIso && new Date(endIso).getTime() <= Date.now() && values.isActive) {
      const confirm = await Swal.fire({
        title: "The end date has already passed",
        text: "This banner will be saved but will not show on the website. Save anyway?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Save anyway",
        confirmButtonColor: "#166b40",
      });
      if (!confirm.isConfirmed) return;
    }
    const t = (s: string) => s.trim();
    const payload: HomeBannerInput = {
      eyebrow: t(values.eyebrow),
      titleLine1: t(values.titleLine1),
      titleLine2: t(values.titleLine2),
      titleHighlight: t(values.titleHighlight),
      subtitle: t(values.subtitle),
      primaryButtonLabel: t(values.primaryButtonLabel),
      primaryButtonLink: t(values.primaryButtonLink),
      secondaryButtonLabel: t(values.secondaryButtonLabel),
      secondaryButtonLink: t(values.secondaryButtonLink),
      image: t(values.image),
      mobileImage: t(values.mobileImage),
      imageAlt: t(values.imageAlt),
      isActive: values.isActive,
      startAt: startIso,
      endAt: endIso,
    };
    setSaving(true);
    try {
      if (bannerId) await home2Api.updateBanner(bannerId, payload);
      else await home2Api.createBanner(payload);
      Toast.fire({ icon: "success", iconColor: "#34d399", title: isEdit ? "Banner saved" : "Banner added" });
      router.push("/home-banners");
    } catch (err) {
      Swal.fire({ title: "Could not save the banner", text: errorText(err, "Please try again."), icon: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-[13px] text-[#6c7587]">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-[13px] font-semibold text-red-600">{loadError}</p>
        <Link href="/home-banners" className="text-[12px] font-semibold text-[#166b40] hover:underline">
          ← Back to Home Banners
        </Link>
      </div>
    );
  }

  const primaryConsultation = opensConsultation(values.primaryButtonLink);

  return (
    <div className="min-h-[calc(100vh-100px)] w-full bg-[#fbfbfa] text-[#18233b]">
      <div className="px-[18px] pb-[24px] pt-[14px]">
        {/* HEADER */}
        <div className="mb-[14px] flex flex-wrap items-center justify-between gap-3 border-b-[2px] border-[#293681] pb-[10px]">
          <div className="min-w-0">
            <Link href="/home-banners" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6c7587] hover:text-[#166b40]">
              <ArrowLeft className="h-3.5 w-3.5" /> Home Banners
            </Link>
            <h1 className="mt-0.5 flex items-center gap-2 truncate text-[22px] font-semibold leading-[1.15] tracking-[-0.018em] text-[#23471d]">
              {isEdit ? "Edit Banner" : "Add Banner"}
              {status && (
                <span
                  title={STATUS_STYLE[status].hint}
                  className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tracking-normal ${STATUS_STYLE[status].className}`}
                >
                  {STATUS_STYLE[status].label}
                </span>
              )}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${PUBLIC_SITE_URL}/`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-semibold text-[#414b5e] hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> View Home page
            </a>
            <Link
              href="/home-banners"
              className="inline-flex h-[34px] items-center rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-semibold text-[#414b5e] hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] bg-[#166b40] px-4 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#12593a] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {isEdit ? "Save Changes" : "Add Banner"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* FORM */}
          <div className="min-w-0 space-y-4">
            <Section
              title="Text"
              hint="All optional: only the banner image is required. Leave the text and buttons empty to show only the picture (for example a finished banner design)."
            >
              {overLimitFields.length > 0 && (
                <div className="rounded-[6px] border border-red-200 bg-red-50 px-3 py-2.5 text-[11.5px] font-medium text-red-800">
                  This banner was saved before the character limits, so some text is too long for the design:{" "}
                  <span className="font-semibold">{overLimitFields.join(", ")}</span>. Shorten the fields marked in red to save it.
                </div>
              )}
              <Field label="Eyebrow (small text above the title)" help="Optional. e.g. Rooted in Ayurveda. Focused on you.">
                <TextInput value={values.eyebrow} onChange={set("eyebrow")} placeholder="e.g. Rooted in Ayurveda. Focused on you." maxLength={BANNER_LIMITS.eyebrow} strict />
                <OverLimit value={values.eyebrow} max={BANNER_LIMITS.eyebrow} />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Title line 1">
                  <TextInput value={values.titleLine1} onChange={set("titleLine1")} placeholder="e.g. Your care." maxLength={BANNER_LIMITS.titleLine1} strict />
                  <OverLimit value={values.titleLine1} max={BANNER_LIMITS.titleLine1} />
                </Field>
                <Field label="Title line 2">
                  <TextInput value={values.titleLine2} onChange={set("titleLine2")} placeholder="e.g. Our Ayurvedic" maxLength={BANNER_LIMITS.titleLine2} strict />
                  <OverLimit value={values.titleLine2} max={BANNER_LIMITS.titleLine2} />
                </Field>
                <Field label="Title highlight (italic)">
                  <TextInput value={values.titleHighlight} onChange={set("titleHighlight")} placeholder="e.g. approach." maxLength={BANNER_LIMITS.titleHighlight} strict />
                  <OverLimit value={values.titleHighlight} max={BANNER_LIMITS.titleHighlight} />
                </Field>
              </div>
              <p className="-mt-2 text-[10.5px] font-medium text-[#8a93a3]">
                Each title part starts on a new line; the highlight is shown in italics. The character limits keep every line on one line, as in the current design.
              </p>
              <Field label="Subtitle" help="1–2 short sentences under the title.">
                <Textarea
                  value={values.subtitle}
                  onChange={set("subtitle")}
                  placeholder="e.g. Doctor consultations, Panchakarma therapies and Ayurvedic medicines, with care tailored to you."
                  rows={2}
                  maxLength={BANNER_LIMITS.subtitle}
                  strict
                />
                <OverLimit value={values.subtitle} max={BANNER_LIMITS.subtitle} />
              </Field>
            </Section>

            <Section title="Buttons" hint="Optional. Leave a button's text empty to hide that button.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="First button text (dark)">
                  <TextInput value={values.primaryButtonLabel} onChange={set("primaryButtonLabel")} placeholder="e.g. Book a Consultation" maxLength={BANNER_LIMITS.primaryButtonLabel} strict />
                  <OverLimit value={values.primaryButtonLabel} max={BANNER_LIMITS.primaryButtonLabel} />
                </Field>
                <Field
                  label="First button link"
                  help={
                    primaryConsultation
                      ? "Opens the “Plan your consultation” form."
                      : "Opens this page. Use a path like /treatments or a full https:// link."
                  }
                >
                  <TextInput
                    value={values.primaryButtonLink}
                    onChange={set("primaryButtonLink")}
                    placeholder="Empty = opens the consultation form"
                    maxLength={300}
                  />
                  <LinkShortcuts value={values.primaryButtonLink} onPick={set("primaryButtonLink")} consultation />
                </Field>
                <Field label="Second button text (light)">
                  <TextInput value={values.secondaryButtonLabel} onChange={set("secondaryButtonLabel")} placeholder="e.g. Explore Therapies" maxLength={BANNER_LIMITS.secondaryButtonLabel} strict />
                  <OverLimit value={values.secondaryButtonLabel} max={BANNER_LIMITS.secondaryButtonLabel} />
                </Field>
                <Field label="Second button link" help="Empty = /treatments.">
                  <TextInput value={values.secondaryButtonLink} onChange={set("secondaryButtonLink")} placeholder="e.g. /treatments" maxLength={300} />
                  <LinkShortcuts value={values.secondaryButtonLink} onPick={set("secondaryButtonLink")} consultation={false} />
                </Field>
              </div>
            </Section>

            <Section
              title="Images"
              hint={
                hasText
                  ? "Uploads are stored in Cloudinary. The text sits on the left side of the banner, so keep that side of the picture calm and put the subject on the right."
                  : "Uploads are stored in Cloudinary. This banner has no text, so the picture is shown on its own, centred. The banner keeps the same height on every screen, so wide screens cut a little off the top and bottom and narrower ones cut the sides: keep any text or logo in your design inside the middle 1000 × 500 px."
              }
            >
              <Field
                label="Desktop image"
                required
                help={
                  hasText
                    ? "Required. Best size: 1920 × 840 px (wide), WebP or JPG, under about 400 KB."
                    : "Required. Best size: 1920 × 640 px (wide), WebP or JPG, under about 400 KB."
                }
              >
                <ImageUploadField value={values.image} onChange={set("image")} />
              </Field>
              <Field
                label="Mobile image (optional)"
                help={
                  hasText
                    ? "Shown on phones (screens under 768 px). Best size: 800 × 1000 px (portrait). Empty = phones show the desktop image."
                    : "Recommended for a banner without text: phones show only the middle of the desktop picture. Best size: 800 × 1000 px (portrait)."
                }
              >
                <ImageUploadField value={values.mobileImage} onChange={set("mobileImage")} />
              </Field>
              <Field label="Image description (alt text)" help="Describes the picture for search engines and screen readers.">
                <TextInput
                  value={values.imageAlt}
                  onChange={set("imageAlt")}
                  placeholder="e.g. Vaidhyashala clinic reception and lounge"
                  maxLength={300}
                />
              </Field>
            </Section>

            <Section
              title="Schedule & visibility"
              hint={`The banner shows only while it is switched on and between these dates. Times are in your time zone (${timeZone}).`}
            >
              <div>
                <FieldLabel>Show on website</FieldLabel>
                <div className="flex items-center gap-2">
                  <Toggle checked={values.isActive} onChange={set("isActive")} />
                  <span className={`text-[12px] font-semibold ${values.isActive ? "text-[#16a34a]" : "text-[#dc2626]"}`}>
                    {values.isActive ? "On" : "Off"}
                  </span>
                </div>
              </div>
              {/* Side by side only when both fit with their Clear button; otherwise one per row */}
              <div className="flex flex-wrap gap-x-6 gap-y-4">
                <div className="min-w-[min(300px,100%)] flex-1">
                  <Field label="Start showing from">
                    <DateTimeField value={values.startAt} onChange={set("startAt")} placeholder="Empty = right away" />
                  </Field>
                </div>
                <div className="min-w-[min(300px,100%)] flex-1">
                  <Field label="Stop showing after">
                    <DateTimeField value={values.endAt} onChange={set("endAt")} placeholder="Empty = never ends" />
                  </Field>
                </div>
              </div>
              {status && (
                <div className="flex items-start gap-2 rounded-[6px] border border-[#e8e5df] bg-[#fafaf8] px-3 py-2.5 text-[11.5px] font-medium text-[#414b5e]">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#166b40]" />
                  <p>
                    {status === "off" && "Switched off: this banner will not show on the website."}
                    {status === "live" &&
                      (endIso
                        ? `After saving, this banner shows on the website until ${formatDateTime(endIso)}.`
                        : "After saving, this banner shows on the website right away, with no end date.")}
                    {status === "scheduled" &&
                      `This banner will start showing on ${formatDateTime(startIso)}${endIso ? ` and stop after ${formatDateTime(endIso)}` : ""}.`}
                    {status === "expired" && "The end date has passed, so this banner will not show on the website."}
                  </p>
                </div>
              )}
            </Section>

            <Section title="Slideshow timing" hint="How long each banner stays before the next one slides in. One setting for all banners.">
              <SlideTimingField />
            </Section>
          </div>

          {/* LIVE PREVIEW */}
          <aside className="min-w-0">
            <div className="rounded-[8px] border border-[#e8e5df] bg-white p-4 xl:sticky xl:top-4">
              <BannerPreview values={values} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
