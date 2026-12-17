"use client";

import { useState } from "react";
import { Poppins } from "next/font/google";
import { ArrowRight, Monitor, Smartphone } from "lucide-react";
import ProductImage from "@/components/products/ProductImage";
import { DEFAULT_BANNER_IMAGE, bannerHasText } from "./bannerUtils";

export interface BannerPreviewValues {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  titleHighlight: string;
  subtitle: string;
  primaryButtonLabel: string;
  secondaryButtonLabel: string;
  image: string;
  mobileImage: string;
  imageAlt: string;
}

const GREEN = "text-[#0F382B]";

/** The website's only typeface, so the preview wraps text where the website does */
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], display: "swap" });

/**
 * The banner as the website's Home page shows it. Desktop is the 1400 px wide layout scaled
 * down to the box (sizes in container units), mobile is shown at real size.
 */
export default function BannerPreview({ values }: { values: BannerPreviewValues }) {
  const [view, setView] = useState<"desktop" | "mobile">("desktop");
  const image = values.image || DEFAULT_BANNER_IMAGE;
  const lines = [values.titleLine1, values.titleLine2].filter(Boolean);
  // Without any text the website shows the picture on its own, centred and without the fade
  const hasText = bannerHasText(values);
  const imageClass = `absolute inset-0 h-full w-full object-cover ${hasText ? "object-right" : "object-center"}`;
  const hasTitle = lines.length > 0 || Boolean(values.titleHighlight);

  const tab = (key: "desktop" | "mobile", label: string, Icon: typeof Monitor) => (
    <button
      type="button"
      onClick={() => setView(key)}
      className={`inline-flex h-[28px] items-center gap-1.5 rounded-[5px] px-2.5 text-[11.5px] font-semibold transition ${view === key ? "bg-[#166b40] text-white" : "text-[#6c7587] hover:bg-slate-100"
        }`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-[#23471d]">Live preview</p>
        <div className="flex items-center gap-1 rounded-[6px] border border-[#e5e6e2] p-0.5">
          {tab("desktop", "Desktop", Monitor)}
          {tab("mobile", "Mobile", Smartphone)}
        </div>
      </div>

      {view === "desktop" ? (
        <div className={`${poppins.className} @container relative aspect-[1400/580] w-full overflow-hidden rounded-[6px] border border-[#e6dfd1] bg-[#FAF7F2]`}>
          <ProductImage src={image} alt={values.imageAlt} className={imageClass} />
          {hasText && (
            <div className="relative flex h-full flex-col justify-center px-[2.3cqw]">
              <div className="max-w-[48cqw]">
                {values.eyebrow && (
                  <p className="text-[0.96cqw] font-semibold uppercase tracking-[0.14cqw] text-[#A58351]">{values.eyebrow}</p>
                )}
                {hasTitle && (
                  <p className={`mt-[0.7cqw] text-[4.85cqw] font-medium leading-[1.06] tracking-[-0.02em] ${GREEN}`}>
                    {lines.map((l, i) => (
                      <span key={i} className="block">
                        {l}
                      </span>
                    ))}
                    {values.titleHighlight && <span className="block italic">{values.titleHighlight}</span>}
                  </p>
                )}
                {values.subtitle && (
                  <p className="mt-[1.15cqw] max-w-[37cqw] text-[1.29cqw] font-medium leading-[1.6] text-[#4A5950]">{values.subtitle}</p>
                )}
                {(values.primaryButtonLabel || values.secondaryButtonLabel) && (
                  <div className="mt-[2.3cqw] flex items-center gap-[1.15cqw]">
                    {values.primaryButtonLabel && (
                      <span className="inline-flex items-center gap-[0.85cqw] rounded-[0.43cqw] bg-[#0A3527] px-[2.3cqw] py-[1.15cqw] text-[1.15cqw] font-semibold text-white">
                        {values.primaryButtonLabel}
                        <ArrowRight className="h-[1.4cqw] w-[1.4cqw]" />
                      </span>
                    )}
                    {values.secondaryButtonLabel && (
                      <span className="inline-flex items-center rounded-[0.43cqw] border border-[#D0C9BD] bg-[#FAF7F2]/80 px-[2.3cqw] py-[1.15cqw] text-[1.15cqw] font-semibold text-[#0E382B]">
                        {values.secondaryButtonLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex justify-center">
          <div className={`${poppins.className} relative min-h-[440px] w-[360px] overflow-hidden rounded-[14px] border-[6px] border-[#1f2937] bg-[#FAF7F2]`}>
            <ProductImage src={values.mobileImage || image} alt={values.imageAlt} className={imageClass} />
            {hasText && <div className="absolute inset-0 bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/90 to-transparent" />}
            <div className="relative flex min-h-[428px] flex-col justify-center px-4 py-10">
              {values.eyebrow && (
                <p className="text-[12.5px] font-semibold uppercase tracking-[2px] text-[#A58351]">{values.eyebrow}</p>
              )}
              {hasTitle && (
                <p className={`mt-2.5 text-[40px] font-medium leading-[1.06] tracking-[-0.02em] ${GREEN}`}>
                  {lines.map((l, i) => (
                    <span key={i} className="block">
                      {l}
                    </span>
                  ))}
                  {values.titleHighlight && <span className="block italic">{values.titleHighlight}</span>}
                </p>
              )}
              {values.subtitle && <p className="mt-3.5 text-[16px] font-medium leading-[1.6] text-[#4A5950]">{values.subtitle}</p>}
              {(values.primaryButtonLabel || values.secondaryButtonLabel) && (
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {values.primaryButtonLabel && (
                    <span className="inline-flex items-center gap-2 rounded-md bg-[#0A3527] px-6 py-3 text-[15px] font-semibold text-white">
                      {values.primaryButtonLabel}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                  {values.secondaryButtonLabel && (
                    <span className="inline-flex items-center rounded-md border border-[#D0C9BD] bg-[#FAF7F2]/80 px-6 py-3 text-[15px] font-semibold text-[#0E382B]">
                      {values.secondaryButtonLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="mt-2 text-[10.5px] font-medium text-[#8a93a3]">
        {!hasText && values.image ? "No text: the picture is shown on its own. " : ""}
        {values.image ? "" : "No image yet (required): upload the banner image. "}
        {view === "mobile" && !values.mobileImage ? "No mobile image: phones show the desktop image. " : ""}
        Shown in the website&apos;s font (Poppins).
      </p>
    </div>
  );
}
