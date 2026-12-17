"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Images, Loader2, Plus } from "lucide-react";
import { home2Api, type HomeBanner } from "@/lib/home2Api";
import ProductImage from "@/components/products/ProductImage";
import SlideTimingField from "./SlideTimingField";
import { DEFAULT_BANNER_IMAGE, STATUS_STYLE, bannerStatus, bannerTitle } from "./bannerUtils";

/**
 * Body of the Home page's "Hero Banners" section in Pages & CMS: the banners are edited on their
 * own page (Content Management → Home Banners), so this shows them and links there.
 */
export default function HomeBannersSectionLink() {
  const [banners, setBanners] = useState<HomeBanner[] | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    home2Api
      .listBanners()
      .then((list) => {
        if (cancelled) return;
        setBanners(list);
        setNow(Date.now());
      })
      .catch(() => !cancelled && setError("Could not load the banners."));
    return () => {
      cancelled = true;
    };
  }, []);

  const live = banners?.filter((b) => bannerStatus(b, now) === "live").length ?? 0;

  return (
    <div className="rounded-[6px] border border-[#e2e8f0] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#f0fdf4] text-[#166b40]">
            <Images className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#18233b]">The banners are managed on the Home Banners page</p>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#6c7587]">
              Add several banners, schedule when each one shows, change their order and the slide timing there. The switch
              above turns the whole banner section on or off.
            </p>
            <p className="mt-1.5 text-[11.5px] font-semibold text-[#414b5e]">
              {error ? (
                <span className="text-red-600">{error}</span>
              ) : banners === null ? (
                <span className="inline-flex items-center gap-1.5 text-[#6c7587]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading banners…
                </span>
              ) : (
                `${banners.length} banner${banners.length === 1 ? "" : "s"} · ${live} live now`
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/home-banners/new"
            className="inline-flex h-[32px] items-center gap-1.5 rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-semibold text-[#414b5e] hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> Add Banner
          </Link>
          <Link
            href="/home-banners"
            className="inline-flex h-[32px] items-center gap-1.5 rounded-[6px] bg-[#166b40] px-4 text-[12px] font-semibold text-white shadow-sm hover:bg-[#12593a]"
          >
            Manage Home Banners <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="mt-3 border-t border-[#f0f0ec] pt-3">
        <SlideTimingField compact />
      </div>

      {banners && banners.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#f0f0ec] pt-3">
          {banners.map((b) => {
            const status = bannerStatus(b, now);
            return (
              <Link
                key={b._id}
                href={`/home-banners/${b._id}`}
                title={`Edit: ${bannerTitle(b)}`}
                className="group w-[150px] overflow-hidden rounded-[6px] border border-[#e6dfd1] bg-white hover:border-[#166b40]"
              >
                <div className="h-[60px] w-full overflow-hidden">
                  <ProductImage
                    src={b.image || DEFAULT_BANNER_IMAGE}
                    alt={b.imageAlt || bannerTitle(b)}
                    className="h-full w-full object-cover object-right"
                  />
                </div>
                <div className="px-2 py-1.5">
                  <p className="truncate text-[11px] font-semibold text-[#18233b] group-hover:text-[#166b40]">{bannerTitle(b)}</p>
                  <span className={`mt-1 inline-block rounded-full border px-1.5 text-[9.5px] font-semibold ${STATUS_STYLE[status].className}`}>
                    {STATUS_STYLE[status].label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
