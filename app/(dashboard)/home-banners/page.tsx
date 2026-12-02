"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowDown, ArrowUp, Copy, ExternalLink, Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { ApiRequestError } from "@/lib/api";
import { PUBLIC_SITE_URL } from "@/lib/cmsPages";
import { home2Api, type HomeBanner } from "@/lib/home2Api";
import { FieldLabel, Toggle } from "@/components/pages-cms/fields";
import ProductImage from "@/components/products/ProductImage";
import {
  DEFAULT_BANNER_IMAGE,
  STATUS_STYLE,
  type BannerStatus,
  bannerStatus,
  bannerTitle,
  formatDateTime,
} from "@/components/home-banners/bannerUtils";

/* The banners (slides) at the top of the website's Home page, and the slideshow settings.
   Backend: /api/cms/home2/banners; settings live in the Home page's "hero" section. */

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

const TH = "whitespace-nowrap px-[10px] py-[7px] text-[10.5px] font-bold uppercase tracking-wide text-white";
const TABS: Array<{ key: "all" | BannerStatus; label: string }> = [
  { key: "all", label: "All Banners" },
  { key: "live", label: "Live" },
  { key: "scheduled", label: "Scheduled" },
  { key: "expired", label: "Ended" },
  { key: "off", label: "Off" },
];

const COPY_FIELDS = [
  "eyebrow",
  "titleLine1",
  "titleLine2",
  "titleHighlight",
  "subtitle",
  "primaryButtonLabel",
  "primaryButtonLink",
  "secondaryButtonLabel",
  "secondaryButtonLink",
  "image",
  "mobileImage",
  "imageAlt",
  "startAt",
  "endAt",
] as const;

export default function HomeBannersPage() {
  const router = useRouter();
  const [banners, setBanners] = useState<HomeBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  // Slideshow settings (Home page → hero section)
  const [heroOn, setHeroOn] = useState(true);
  const [seconds, setSeconds] = useState("6");
  const [savedSettings, setSavedSettings] = useState({ heroOn: true, seconds: "6" });
  const [savingSettings, setSavingSettings] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, page] = await Promise.all([home2Api.listBanners(), home2Api.getPage()]);
      setBanners(list);
      const hero = page.sections.hero ?? {};
      const settings = { heroOn: hero.isActive !== false, seconds: String(Number(hero.autoplaySeconds) || 6) };
      setHeroOn(settings.heroOn);
      setSeconds(settings.seconds);
      setSavedSettings(settings);
      setNow(Date.now());
      setLoadError("");
    } catch (err) {
      setLoadError(errorText(err, "Could not load the banners."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
    // Keep the Live / Scheduled badges current while the page stays open
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const statuses = useMemo(() => new Map(banners.map((b) => [b._id, bannerStatus(b, now)])), [banners, now]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: banners.length, live: 0, scheduled: 0, expired: 0, off: 0 };
    statuses.forEach((s) => (c[s] += 1));
    return c;
  }, [banners.length, statuses]);
  const rows = tab === "all" ? banners : banners.filter((b) => statuses.get(b._id) === tab);
  const settingsChanged = heroOn !== savedSettings.heroOn || seconds !== savedSettings.seconds;

  const saveSettings = async () => {
    const n = Number(seconds);
    if (!/^\d+$/.test(seconds.trim()) || n < 3 || n > 30) {
      Swal.fire({ title: "Please check the timing", text: "Slide time must be a whole number from 3 to 30 seconds.", icon: "warning" });
      return;
    }
    setSavingSettings(true);
    try {
      await home2Api.updateSection("hero", { isActive: heroOn, autoplaySeconds: n });
      setSavedSettings({ heroOn, seconds: String(n) });
      setSeconds(String(n));
      Toast.fire({ icon: "success", iconColor: "#34d399", title: "Banner settings saved" });
    } catch (err) {
      Swal.fire({ title: "Could not save the settings", text: errorText(err, "Please try again."), icon: "error" });
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleVisible = async (banner: HomeBanner, isActive: boolean) => {
    setBusyId(banner._id);
    setBanners((prev) => prev.map((b) => (b._id === banner._id ? { ...b, isActive } : b)));
    try {
      await home2Api.updateBanner(banner._id, { isActive });
      Toast.fire({ icon: "success", iconColor: "#34d399", title: isActive ? "Banner switched on" : "Banner switched off" });
    } catch (err) {
      setBanners((prev) => prev.map((b) => (b._id === banner._id ? { ...b, isActive: !isActive } : b)));
      Toast.fire({ icon: "error", iconColor: "#f87171", title: errorText(err, "Could not update the banner.") });
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= banners.length) return;
    const previous = banners;
    const next = [...banners];
    [next[index], next[target]] = [next[target], next[index]];
    setBanners(next.map((b, i) => ({ ...b, order: i + 1 })));
    try {
      setBanners(await home2Api.reorderBanners(next.map((b) => b._id)));
    } catch (err) {
      setBanners(previous);
      Toast.fire({ icon: "error", iconColor: "#f87171", title: errorText(err, "Could not change the order.") });
    }
  };

  const duplicate = async (banner: HomeBanner) => {
    setBusyId(banner._id);
    try {
      const data = Object.fromEntries(COPY_FIELDS.map((f) => [f, banner[f]]));
      // The copy starts switched off, so it never shows twice by accident
      const copy = await home2Api.createBanner({ ...data, isActive: false });
      Toast.fire({ icon: "success", iconColor: "#34d399", title: "Copy created (switched off)" });
      router.push(`/home-banners/${copy._id}`);
    } catch (err) {
      Swal.fire({ title: "Could not copy the banner", text: errorText(err, "Please try again."), icon: "error" });
      setBusyId(null);
    }
  };

  const remove = async (banner: HomeBanner) => {
    const result = await Swal.fire({
      title: `Delete "${bannerTitle(banner)}"?`,
      text: "It will be removed from the website. This cannot be undone — to keep it, switch it off instead.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#dc2626",
    });
    if (!result.isConfirmed) return;
    setBusyId(banner._id);
    try {
      await home2Api.deleteBanner(banner._id);
      setBanners((prev) => prev.filter((b) => b._id !== banner._id));
      Toast.fire({ icon: "success", iconColor: "#34d399", title: "Banner deleted" });
    } catch (err) {
      Swal.fire({ title: "Could not delete the banner", text: errorText(err, "Please try again."), icon: "error" });
    } finally {
      setBusyId(null);
    }
  };

  const headerButton =
    "inline-flex h-[34px] items-center gap-1.5 rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-bold text-[#414b5e] transition hover:bg-slate-50";
  const iconButton = "flex h-[26px] w-[26px] items-center justify-center rounded-[6px] border transition disabled:opacity-40";

  return (
    <div className="min-h-[calc(100vh-100px)] w-full bg-white text-[#18233b]">
      <div className="flex min-h-full flex-col px-[18px] pb-[16px] pt-[14px]">
        {/* HEADER */}
        <div className="mb-[14px] flex flex-wrap items-start justify-between gap-[10px] border-b-[2px] border-[#293681] pb-[10px]">
          <div>
            <h1 className="text-[22px] font-bold leading-[1.15] tracking-[-0.018em] text-[#23471d]">Home Banners</h1>
            <p className="mt-0.5 text-[12px] font-medium text-[#6c7587]">
              The big banner at the top of the website&apos;s Home page. Add several to show them as a slideshow, and schedule
              when each one starts and ends.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href={`${PUBLIC_SITE_URL}/`} target="_blank" rel="noreferrer" className={headerButton}>
              <ExternalLink className="h-3.5 w-3.5" /> View Home page
            </a>
            <Link
              href="/home-banners/new"
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] bg-[#166b40] px-4 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#12593a]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Banner
            </Link>
          </div>
        </div>

        {/* SLIDESHOW SETTINGS */}
        {!loading && !loadError && (
          <div className="mb-[14px] flex flex-wrap items-end gap-x-8 gap-y-3 rounded-[8px] border border-[#e8e5df] bg-[#fafaf8] px-4 py-3">
            <div>
              <FieldLabel>Show banners on the Home page</FieldLabel>
              <div className="flex h-[32px] items-center gap-2">
                <Toggle checked={heroOn} onChange={setHeroOn} />
                <span className={`text-[12px] font-bold ${heroOn ? "text-[#16a34a]" : "text-[#dc2626]"}`}>{heroOn ? "On" : "Off"}</span>
              </div>
            </div>
            <div>
              <FieldLabel>Change slide every</FieldLabel>
              <div className="flex h-[32px] items-center gap-2">
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={seconds}
                  onChange={(e) => setSeconds(e.target.value)}
                  className="h-[32px] w-[70px] rounded-[5px] border border-[#e5e6e2] bg-white px-2 text-[12px] font-semibold text-[#414b5e] outline-none focus:border-[#8fa98e]"
                />
                <span className="text-[12px] font-medium text-[#6c7587]">seconds (3–30, when more than one banner is live)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={saveSettings}
              disabled={!settingsChanged || savingSettings}
              className="inline-flex h-[32px] items-center gap-1.5 rounded-[6px] bg-[#166b40] px-4 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#12593a] disabled:opacity-40"
            >
              {savingSettings ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save settings
            </button>
          </div>
        )}

        {/* WARNINGS */}
        {!loading && !loadError && !savedSettings.heroOn && (
          <div className="mb-[14px] flex items-start gap-2 rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-medium text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            The banner section is switched off, so the Home page shows no banner at all.
          </div>
        )}
        {!loading && !loadError && savedSettings.heroOn && counts.live === 0 && (
          <div className="mb-[14px] flex items-start gap-2 rounded-[8px] border border-amber-200 bg-amber-50 px-4 py-3 text-[12.5px] font-medium text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            No banner is live right now, so the Home page shows the website&apos;s built-in banner. Switch a banner on, or
            check its dates.
          </div>
        )}

        {/* TABLE CARD */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[7px] border border-[#e8e5df] bg-white">
          {/* TABS */}
          <div className="flex flex-wrap items-center gap-[20px] border-b border-[#e8e5df] px-[16px] pt-[11px]">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative pb-[9px] text-[12.5px] font-bold transition-colors ${tab === t.key ? "text-[#166b40]" : "text-[#6c7587] hover:text-[#18233b]"}`}
              >
                {t.label} ({counts[t.key]})
                {tab === t.key && <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#166b40]" />}
              </button>
            ))}
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e8e5df] bg-[#233D4D]">
                  <th className={`w-[70px] ${TH}`}>Order</th>
                  <th className={`w-[130px] ${TH}`}>Image</th>
                  <th className={TH}>Banner</th>
                  <th className={TH}>Schedule</th>
                  <th className={`${TH} text-center`}>Status</th>
                  <th className={`${TH} text-center`}>On / Off</th>
                  <th className={`${TH} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0ec]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[12px] text-[#6c7587]">
                      Loading banners…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[12px] font-semibold text-red-600">
                      {loadError}
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[12px] text-[#6c7587]">
                      {banners.length === 0 ? "No banners yet. Click “Add Banner” to create the first one." : "No banners in this list."}
                    </td>
                  </tr>
                ) : (
                  rows.map((b) => {
                    const status = statuses.get(b._id) ?? "off";
                    const index = banners.findIndex((x) => x._id === b._id);
                    return (
                      <tr
                        key={b._id}
                        onClick={() => router.push(`/home-banners/${b._id}`)}
                        className={`cursor-pointer transition hover:bg-slate-50/80 ${status === "live" ? "" : "opacity-70"}`}
                      >
                        <td className="px-[10px] py-[8px]" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1">
                            <span className="w-4 text-center text-[12px] font-semibold text-[#6c7587]">{index + 1}</span>
                            {tab === "all" && (
                              <div className="flex flex-col gap-0.5">
                                <button
                                  type="button"
                                  title="Move up"
                                  disabled={index === 0}
                                  onClick={() => move(index, -1)}
                                  className="rounded p-0.5 text-[#6c7587] hover:bg-slate-100 disabled:opacity-25"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Move down"
                                  disabled={index === banners.length - 1}
                                  onClick={() => move(index, 1)}
                                  className="rounded p-0.5 text-[#6c7587] hover:bg-slate-100 disabled:opacity-25"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-[10px] py-[8px]">
                          <div className="h-[52px] w-[110px] overflow-hidden rounded-[5px] border border-[#e6dfd1]">
                            <ProductImage
                              src={b.image || DEFAULT_BANNER_IMAGE}
                              alt={b.imageAlt || bannerTitle(b)}
                              className="h-full w-full object-cover object-right"
                            />
                          </div>
                        </td>
                        <td className="max-w-[340px] px-[10px] py-[8px]">
                          <p className="truncate text-[13px] font-bold text-[#18233b]">{bannerTitle(b)}</p>
                          <p className="truncate text-[11.5px] font-medium text-[#6c7587]" title={b.subtitle}>
                            {b.eyebrow || b.subtitle || "—"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-[10px] py-[8px] text-[11.5px] font-medium text-[#334155]">
                          <p>
                            <span className="text-[#8a93a3]">From:</span> {b.startAt ? formatDateTime(b.startAt) : "Right away"}
                          </p>
                          <p>
                            <span className="text-[#8a93a3]">Until:</span> {b.endAt ? formatDateTime(b.endAt) : "No end date"}
                          </p>
                        </td>
                        <td className="px-[10px] py-[8px] text-center">
                          <span
                            title={STATUS_STYLE[status].hint}
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${STATUS_STYLE[status].className}`}
                          >
                            {STATUS_STYLE[status].label}
                          </span>
                        </td>
                        <td className="px-[10px] py-[8px]" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-center">
                            {busyId === b._id ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[#6c7587]" />
                            ) : (
                              <Toggle checked={b.isActive} onChange={(v) => toggleVisible(b, v)} />
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-[10px] py-[8px]" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/home-banners/${b._id}`}
                              title="Edit banner"
                              className={`${iconButton} border-sky-300/50 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20`}
                            >
                              <Pencil className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              title="Duplicate banner"
                              disabled={busyId === b._id}
                              onClick={() => duplicate(b)}
                              className={`${iconButton} border-violet-300/50 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20`}
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              title="Delete banner"
                              disabled={busyId === b._id}
                              onClick={() => remove(b)}
                              className={`${iconButton} border-red-400/30 bg-red-500/10 text-red-600 hover:bg-red-500/20`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {rows.length > 0 && (
            <div className="border-t border-[#e8e5df] bg-[#fafafa] px-[12px] py-[8px] text-[11.5px] font-semibold text-[#5f6a7c]">
              {counts.live} live of {banners.length} banners · Live banners rotate on the website in this order · Click a row to edit it
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
