"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Timer } from "lucide-react";
import Swal from "sweetalert2";
import { ApiRequestError } from "@/lib/api";
import { home2Api } from "@/lib/home2Api";

/* How many seconds each Home banner stays before the next one slides in. One setting for all
   banners (Home page → hero section → autoplaySeconds); it is saved straight away. */

const QUICK = [3, 4, 5, 6, 8, 10];
const MIN = 3;
const MAX = 30;

const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 2200,
  timerProgressBar: true,
  background: "#1e2433",
  color: "#e2e8f0",
});

export default function SlideTimingField({ compact = false }: { compact?: boolean }) {
  const [saved, setSaved] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    home2Api
      .getPage()
      .then((page) => {
        if (cancelled) return;
        const seconds = Number(page.sections.hero?.autoplaySeconds) || 5;
        setSaved(seconds);
        setCustom(String(seconds));
      })
      .catch(() => !cancelled && setError("Could not load the slide time."));
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (seconds: number) => {
    if (!Number.isInteger(seconds) || seconds < MIN || seconds > MAX) {
      Toast.fire({ icon: "warning", iconColor: "#fbbf24", title: `Choose a whole number from ${MIN} to ${MAX} seconds` });
      return;
    }
    if (seconds === saved) return;
    setSaving(true);
    try {
      await home2Api.updateSection("hero", { autoplaySeconds: seconds });
      setSaved(seconds);
      setCustom(String(seconds));
      Toast.fire({ icon: "success", iconColor: "#34d399", title: `Banners now change every ${seconds} seconds` });
    } catch (err) {
      Toast.fire({
        icon: "error",
        iconColor: "#f87171",
        title: err instanceof ApiRequestError || err instanceof Error ? err.message : "Could not save the slide time",
      });
    } finally {
      setSaving(false);
    }
  };

  const customNumber = Number(custom);
  const customChanged = custom.trim() !== "" && customNumber !== saved;

  return (
    <div className={compact ? "" : "rounded-[6px] border border-[#e8e5df] bg-[#fafaf8] px-3 py-3"}>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-black">
        <Timer className="h-3.5 w-3.5 text-[#166b40]" />
        Change banner every
        {saving && <Loader2 className="h-3 w-3 animate-spin text-[#6c7587]" />}
      </div>
      {error ? (
        <p className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>
      ) : saved === null ? (
        <p className="mt-1 text-[11px] font-medium text-[#6c7587]">Loading…</p>
      ) : (
        <>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {QUICK.map((s) => (
              <button
                key={s}
                type="button"
                disabled={saving}
                onClick={() => save(s)}
                className={`inline-flex h-[28px] items-center gap-1 rounded-full border px-3 text-[11.5px] font-bold transition disabled:opacity-60 ${
                  saved === s
                    ? "border-[#166b40] bg-[#166b40] text-white"
                    : "border-[#e5e6e2] bg-white text-[#414b5e] hover:border-[#166b40] hover:text-[#166b40]"
                }`}
              >
                {saved === s && <Check className="h-3 w-3" />}
                {s} sec
              </button>
            ))}
            <span className="mx-1 text-[11px] font-medium text-[#8a93a3]">or</span>
            <input
              type="number"
              min={MIN}
              max={MAX}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && customChanged && save(customNumber)}
              aria-label="Seconds per banner"
              className="h-[28px] w-[64px] rounded-[5px] border border-[#e5e6e2] bg-white px-2 text-[12px] font-semibold text-[#414b5e] outline-none focus:border-[#8fa98e]"
            />
            <span className="text-[11px] font-medium text-[#6c7587]">sec</span>
            {customChanged && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save(customNumber)}
                className="inline-flex h-[28px] items-center rounded-[5px] bg-[#166b40] px-3 text-[11px] font-bold text-white hover:bg-[#12593a] disabled:opacity-60"
              >
                Save
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[10.5px] font-medium text-[#8a93a3]">
            Saved straight away and used for all banners on the Home page ({MIN}–{MAX} seconds). Only matters when more than one
            banner is live.
          </p>
        </>
      )}
    </div>
  );
}
