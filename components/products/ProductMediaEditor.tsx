"use client";

import { useId, useState } from "react";
import { ImageUploadField } from "@/components/pages-cms/fields";
import { uploadApi } from "@/lib/uploadApi";

const rowChoices = [
  ["feature", "Service feature by row"],
  ["trust-item", "Trust point by row"],
  ["why-choose-item", "Why Choose bullet by row"],
  ["benefit", "Benefit by row"],
  ["ingredient", "Ingredient by row"],
  ["usage-step", "How to Use step by row"],
  ["precaution", "Precaution by row"],
  ["testimonial-feature", "Testimonials footer icon by row"],
] as const;

const groups = [
  { label: "Product gallery and purchase", choices: [
    ["breadcrumb-home", "Breadcrumb home"],
    ["breadcrumb-divider", "Breadcrumb divider"],
    ["gallery-previous", "Previous gallery picture"],
    ["gallery-next", "Next gallery picture"],
    ["video-thumbnail", "Video thumbnail"],
    ["video-play", "Video play button"],
    ["category-badge", "Product category badge"],
    ["rating-star", "Filled rating star"],
    ["rating-empty-star", "Empty rating star"],
    ["rating-customers", "Happy customers"],
    ["net-quantity", "Net quantity"],
    ["quantity-minus", "Decrease quantity"],
    ["quantity-plus", "Increase quantity"],
    ["cart-add", "Add to cart"],
    ["cart-added", "Added to cart button"],
    ["cart-success", "Cart notification success"],
    ["cart-close", "Close cart notification"],
    ["cart-link", "View cart arrow"],
    ["buy-now", "Buy now"],
  ] },
  { label: "Delivery, guidance and trust", choices: [
    ["delivery-artwork", "Check Delivery artwork"],
    ["delivery-location", "Delivery location pin"],
    ["why-choose-artwork", "Why Choose artwork"],
    ["guidance-artwork", "Need Guidance artwork"],
    ["guidance-calendar", "Book a Consultation calendar"],
    ["guidance-arrow", "Book a Consultation arrow"],
    ["trust-heading", "Trust heading"],
  ] },
  { label: "Tabs and usage guide", choices: [
    ["tab-about", "About tab"],
    ["tab-benefits", "Benefits tab"],
    ["tab-ingredients", "Ingredients tab"],
    ["tab-howto", "How to Use tab"],
    ["tab-reviews", "Reviews tab"],
    ["guide-steps", "How to Use heading"],
    ["guide-ingredients", "Key Ingredients heading"],
    ["guide-precautions", "Precautions heading"],
    ["guide-specifications", "Product Specifications heading"],
    ["guide-previous", "Guide slider previous"],
    ["guide-next", "Guide slider next"],
    ["guide-step-arrow", "Arrow between usage steps"],
  ] },
  { label: "Icons for individual rows", choices: rowChoices },
  { label: "Testimonials and related products", choices: [
    ["testimonial-jar", "Testimonials jar artwork"],
    ["testimonial-mortar", "Testimonials mortar artwork"],
    ["testimonial-right", "Testimonials right-side artwork"],
    ["testimonial-star", "Testimonials rating star"],
    ["testimonial-pin", "Testimonials location pin"],
    ["testimonial-quote", "Testimonial quote mark"],
    ["testimonial-verified", "Testimonial verification icon"],
    ["explore-artwork", "Explore More heading artwork"],
    ["explore-arrow", "View Product arrow"],
    ["explore-category", "Category icon on this product’s related card"],
  ] },
  { label: "Product catalog", choices: [
    ["catalog-arrow", "View Details arrow on this product’s catalog card"],
  ] },
] as const;

const rowPlacements = new Set<string>(rowChoices.map(([slot]) => slot));

export default function ProductMediaEditor({ values, onChange, onUploadingChange }: {
  values: Record<string, string>;
  onChange: (slot: string, url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const id = useId();
  const [placement, setPlacement] = useState("delivery-artwork");
  const [row, setRow] = useState("1");
  const [uploading, setUploading] = useState(false);
  const isRow = rowPlacements.has(placement);
  const validRow = !isRow || /^[1-9]\d{0,3}$/.test(row);
  const slot = isRow ? `${placement}-${row}` : placement;
  const uploadState = (active: boolean) => {
    setUploading(active);
    onUploadingChange(active);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <div className="min-w-[180px] flex-1">
          <label htmlFor={id} className="mb-1 block text-[11px] font-semibold text-[#414b5e]">Image or icon placement</label>
          <select id={id} value={placement} disabled={uploading} onChange={(event) => setPlacement(event.target.value)} className="h-[35px] w-full rounded border border-[#cbd5e1] bg-white px-2 text-[12px] text-[#414b5e]">
            {groups.map(({ label, choices }) => (
              <optgroup key={label} label={label}>
                {choices.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        {isRow && (
          <div>
            <label htmlFor={`${id}-row`} className="mb-1 block text-[11px] font-semibold text-[#414b5e]">Row number</label>
            <input id={`${id}-row`} type="number" min="1" max="9999" step="1" value={row} disabled={uploading}
              aria-invalid={!validRow} onChange={(event) => setRow(event.target.value)}
              className="h-[35px] w-[90px] rounded border border-[#cbd5e1] px-2 text-[12px] text-[#414b5e]" />
          </div>
        )}
      </div>
      {validRow ? (
        <ImageUploadField key={slot} value={values[slot] ?? ""} onChange={(url) => onChange(slot, url)} upload={uploadApi.productImage} onUploadingChange={uploadState} />
      ) : (
        <p className="text-[11px] text-red-700">Enter a row number from 1 to 9999.</p>
      )}
      <p className="text-[11px] text-[#6c7587]">Select a placement to upload or replace its image. Clear the image to restore the default and save the product to publish your changes.</p>
      {isRow && <p className="text-[11px] text-[#6c7587]">Row numbers follow the order on the product page.</p>}
    </div>
  );
}
