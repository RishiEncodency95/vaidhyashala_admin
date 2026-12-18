"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Loader2, Plus, Save } from "lucide-react";
import Swal from "sweetalert2";
import { ApiRequestError } from "@/lib/api";
import { PUBLIC_SITE_URL } from "@/lib/cmsPages";
import { productsApi, type Product, type ProductCategory, type ProductInput } from "@/lib/productsApi";
import { uploadApi } from "@/lib/uploadApi";
import { FieldLabel, ImageUploadField, SelectField, TextInput, Textarea, Toggle, VideoUploadField } from "@/components/pages-cms/fields";
import ProductPreview, { POPUP_DEFAULTS } from "./ProductPreview";
import ProductMediaEditor from "./ProductMediaEditor";

/* Add / edit one product of the website's Products page: its card and its product page (/products/<slug>).
   Text limits match the backend (modules/products/products.schema.ts). */

interface FormValues {
  title: string;
  category: string;
  shortDescription: string;
  description: string;
  productType: string;
  packOptions: string;
  availability: string;
  price: string;
  mrp: string;
  productInfo: string;
  directions: string;
  usageNotes: string;
  image: string;
  imageAlt: string;
  galleryImage1: string;
  galleryImage2: string;
  galleryImage3: string;
  video: string;
  howToStep1: string;
  howToStep2: string;
  howToStep3: string;
  additionalHowToSteps: string;
  guideImage: string;
  keyIngredients: string;
  precautions: string;
  netQuantity: string;
  formulationType: string;
  manufacturer: string;
  shelfLife: string;
  batchExpiry: string;
  countryOfOrigin: string;
  additionalSpecifications: string;
  benefits: string;
  rating: string;
  reviewCount: string;
  happyCustomers: string;
  aboutImage: string;
  mediaOverrides: Record<string, string>;
  isActive: boolean;
  order: string;
}

const BLANK: FormValues = {
  title: "",
  category: "",
  shortDescription: "",
  description: "",
  productType: "",
  packOptions: POPUP_DEFAULTS.packOptions,
  availability: POPUP_DEFAULTS.availability,
  price: "",
  mrp: "",
  productInfo: "",
  directions: "",
  usageNotes: POPUP_DEFAULTS.usageNotes,
  image: "",
  imageAlt: "",
  galleryImage1: "",
  galleryImage2: "",
  galleryImage3: "",
  video: "",
  howToStep1: "",
  howToStep2: "",
  howToStep3: "",
  additionalHowToSteps: "",
  guideImage: "",
  keyIngredients: "",
  precautions: "",
  netQuantity: "",
  formulationType: "",
  manufacturer: "",
  shelfLife: "",
  batchExpiry: "",
  countryOfOrigin: "India",
  additionalSpecifications: "",
  benefits: "",
  rating: "",
  reviewCount: "",
  happyCustomers: "",
  aboutImage: "",
  mediaOverrides: {},
  isActive: true,
  order: "",
};

const imageFields = ["image", "imageAlt", "galleryImage1", "galleryImage2", "galleryImage3", "guideImage", "aboutImage"] as const;
const mediaFields = new Set<keyof FormValues>([...imageFields, "mediaOverrides"]);

const fromProduct = (p: Product): FormValues => ({
  title: p.title ?? "",
  category: p.category?._id ?? "",
  shortDescription: p.shortDescription ?? "",
  description: p.description ?? "",
  productType: p.productType ?? "",
  packOptions: p.packOptions ?? "",
  availability: p.availability ?? "",
  price: p.price ? String(p.price) : "",
  mrp: p.mrp ? String(p.mrp) : "",
  productInfo: p.productInfo ?? "",
  directions: p.directions ?? "",
  usageNotes: p.usageNotes ?? "",
  image: p.image ?? "",
  imageAlt: p.imageAlt ?? "",
  galleryImage1: p.galleryImage1 ?? "",
  galleryImage2: p.galleryImage2 ?? "",
  galleryImage3: p.galleryImage3 ?? "",
  video: p.video ?? "",
  howToStep1: p.howToStep1 ?? "",
  howToStep2: p.howToStep2 ?? "",
  howToStep3: p.howToStep3 ?? "",
  additionalHowToSteps: p.additionalHowToSteps ?? "",
  guideImage: p.guideImage ?? "",
  keyIngredients: p.keyIngredients ?? "",
  precautions: p.precautions ?? "",
  netQuantity: p.netQuantity ?? "",
  formulationType: p.formulationType ?? "",
  manufacturer: p.manufacturer ?? "",
  shelfLife: p.shelfLife ?? "",
  batchExpiry: p.batchExpiry ?? "",
  countryOfOrigin: p.countryOfOrigin ?? "India",
  additionalSpecifications: p.additionalSpecifications ?? "",
  benefits: p.benefits ?? "",
  rating: p.rating ? String(p.rating) : "",
  reviewCount: p.reviewCount ? String(p.reviewCount) : "",
  happyCustomers: p.happyCustomers ?? "",
  aboutImage: p.aboutImage ?? "",
  mediaOverrides: p.mediaOverrides ?? {},
  isActive: p.isActive !== false,
  order: p.order ? String(p.order) : "",
});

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

function Field({ label, required, help, children }: { label: string; required?: boolean; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
      {help && <p className="mt-1 text-[10.5px] font-medium text-[#8a93a3]">{help}</p>}
    </div>
  );
}

/** Category option value for a built-in category that is not in the list yet (added when the product is saved) */
const builtinCategoryValue = (slug: string) => `builtin:${slug}`;

export default function ProductForm({ productId, websiteSlug }: { productId?: string; websiteSlug?: string }) {
  const router = useRouter();
  const isEdit = Boolean(productId || websiteSlug);
  /** Editing one of the website's built-in products: shown on the website as it is until it is saved here */
  const [builtinCategory, setBuiltinCategory] = useState<{ slug: string; name: string } | null>(null);
  const [values, setValues] = useState<FormValues>(BLANK);
  const loadedProduct = useRef<FormValues>(BLANK);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingImageUploads, setPendingImageUploads] = useState(0);
  const [slug, setSlug] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      productsApi.listCategories(),
      productId ? productsApi.getProduct(productId) : Promise.resolve(null),
      websiteSlug ? productsApi.listWebsiteDefaults() : Promise.resolve(null),
    ])
      .then(([cats, product, defaults]) => {
        if (cancelled) return;
        setCategories(cats);
        if (websiteSlug) {
          const original = defaults?.find((d) => d.slug === websiteSlug);
          if (!original) {
            setLoadError("This website product is already saved in the list (or no longer exists). Please open it from Products.");
            return;
          }
          // Its category: the one in the list with the same slug or name, else the built-in one (added on save)
          const inList = cats.find(
            (c) => c.slug === original.category || c.name.trim().toLowerCase() === original.categoryName.trim().toLowerCase(),
          );
          if (!inList) setBuiltinCategory({ slug: original.category, name: original.categoryName });
          const loaded = fromProduct({ ...original, _id: "", isActive: true, category: null });
          setValues({ ...loaded, category: inList ? inList._id : builtinCategoryValue(original.category) });
          setSlug(original.slug);
        } else if (product) {
          const loaded = fromProduct(product);
          loadedProduct.current = loaded;
          setValues(loaded);
          setSlug(product.slug);
        } else {
          setValues((v) => ({ ...v, category: v.category || cats.find((c) => c.isActive)?._id || cats[0]?._id || "" }));
        }
      })
      .catch((err) => !cancelled && setLoadError(errorText(err, "Could not load the product.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [productId, websiteSlug]);

  const set = <K extends keyof FormValues>(key: K) => (value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const trackImageUpload = (uploading: boolean) => {
    setPendingImageUploads((count) => count + (uploading ? 1 : -1));
  };

  const categoryOptions = useMemo(
    () => [
      ...(values.category ? [] : [{ label: "Select a category…", value: "" }]),
      ...categories.map((c) => ({ label: c.isActive ? c.name : `${c.name} (hidden on website)`, value: c._id })),
      ...(builtinCategory ? [{ label: `${builtinCategory.name} (added when you save)`, value: builtinCategoryValue(builtinCategory.slug) }] : []),
    ],
    [categories, values.category, builtinCategory],
  );
  const categoryName =
    categories.find((c) => c._id === values.category)?.name ??
    (builtinCategory && values.category === builtinCategoryValue(builtinCategory.slug) ? builtinCategory.name : "");
  const selectedCategoryHidden = categories.find((c) => c._id === values.category)?.isActive === false;

  const addCategory = async () => {
    const { value: name } = await Swal.fire({
      title: "New category",
      input: "text",
      inputLabel: "Shown as a filter on the website's Products page",
      inputPlaceholder: "e.g. Therapy Oils",
      showCancelButton: true,
      confirmButtonText: "Add category",
      confirmButtonColor: "#166b40",
      inputValidator: (v) => (!v.trim() ? "Please enter a name" : v.trim().length > 80 ? "Keep it under 80 characters" : null),
    });
    if (!name) return;
    try {
      const created = await productsApi.createCategory({ name: String(name).trim() });
      setCategories((prev) => [...prev, created]);
      set("category")(created._id);
      Toast.fire({ icon: "success", iconColor: "#34d399", title: `Category "${created.name}" added` });
    } catch (err) {
      Swal.fire({ title: "Could not add the category", text: errorText(err, "Please try again."), icon: "error" });
    }
  };

  const validate = (): string | null => {
    if (!values.title.trim()) return "Please enter the product name.";
    if (!values.category) return "Please choose a category (or add one).";
    if (!values.image.trim()) return "Please add the main product image.";
    if (values.price && !/^\d+(\.\d{1,2})?$/.test(values.price.trim())) return "Selling price must be a number, e.g. 450.";
    if (values.mrp && !/^\d+(\.\d{1,2})?$/.test(values.mrp.trim())) return "MRP must be a number, e.g. 600.";
    if (Number(values.mrp) && Number(values.price) > Number(values.mrp)) return "Selling price cannot be higher than the MRP.";
    if (values.order && !/^\d+$/.test(values.order.trim())) return "Display order must be a whole number.";
    if (values.rating.trim() && !(/^\d(\.\d)?$/.test(values.rating.trim()) && Number(values.rating) <= 5)) {
      return "Rating must be a number from 0 to 5, e.g. 4.8.";
    }
    if (values.reviewCount.trim() && !/^\d+$/.test(values.reviewCount.trim())) return "Number of reviews must be a whole number.";
    if (values.additionalSpecifications.split("\n").some((line) => line.trim() && !/^[^:]+:\s*\S/.test(line.trim()))) {
      return "Enter each additional specification as Label: Value.";
    }
    return null;
  };

  const save = async () => {
    if (saving || pendingImageUploads > 0) return;
    const original = loadedProduct.current;
    const originalMedia = original.mediaOverrides;
    const mediaChanges = Object.fromEntries(
      Array.from(new Set([...Object.keys(originalMedia), ...Object.keys(values.mediaOverrides)]))
        .map((slot) => [slot, (values.mediaOverrides[slot] ?? "").trim()] as const)
        .filter(([slot, url]) => url !== (originalMedia[slot] ?? "")),
    );
    const imageChanges = Object.fromEntries(imageFields
      .filter((field) => values[field] !== original[field])
      .map((field) => [field, values[field].trim()]));
    const changedMedia = Object.keys(mediaChanges).length > 0;
    const artworkOnly = productId && (changedMedia || Object.keys(imageChanges).length > 0) &&
      (values.image === original.image || values.image.trim()) &&
      (Object.keys(values) as (keyof FormValues)[]).every(
        (key) => mediaFields.has(key) || values[key] === original[key],
      );
    const problem = artworkOnly ? null : validate();
    if (problem) {
      Swal.fire({ title: "Please check the form", text: problem, icon: "warning", confirmButtonColor: "#166b40" });
      return;
    }
    const t = (s: string) => s.trim();
    const payload: ProductInput = {
      title: t(values.title),
      category: values.category,
      shortDescription: t(values.shortDescription),
      description: t(values.description),
      productType: t(values.productType),
      packOptions: t(values.packOptions),
      availability: t(values.availability),
      price: Number(values.price) || 0,
      mrp: Number(values.mrp) || 0,
      productInfo: t(values.productInfo),
      directions: t(values.directions),
      usageNotes: values.usageNotes
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
      image: t(values.image),
      imageAlt: t(values.imageAlt),
      galleryImage1: t(values.galleryImage1),
      galleryImage2: t(values.galleryImage2),
      galleryImage3: t(values.galleryImage3),
      video: t(values.video),
      howToStep1: t(values.howToStep1),
      howToStep2: t(values.howToStep2),
      howToStep3: t(values.howToStep3),
      additionalHowToSteps: values.additionalHowToSteps.split("\n").map(t).filter(Boolean).join("\n"),
      guideImage: t(values.guideImage),
      keyIngredients: values.keyIngredients
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
      precautions: values.precautions
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
      netQuantity: t(values.netQuantity),
      formulationType: t(values.formulationType),
      manufacturer: t(values.manufacturer),
      shelfLife: t(values.shelfLife),
      batchExpiry: t(values.batchExpiry),
      countryOfOrigin: t(values.countryOfOrigin) || "India",
      additionalSpecifications: values.additionalSpecifications.split("\n").map(t).filter(Boolean).join("\n"),
      benefits: values.benefits
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
      rating: Number(values.rating) || 0,
      reviewCount: Number(values.reviewCount) || 0,
      happyCustomers: t(values.happyCustomers),
      aboutImage: t(values.aboutImage),
      ...(changedMedia ? { mediaOverrides: mediaChanges } : {}),
      isActive: values.isActive,
      ...(values.order.trim() ? { order: Number(values.order.trim()) } : {}),
    };
    setSaving(true);
    try {
      if (websiteSlug) {
        // A built-in category not in the list yet goes as its slug; the backend adds it
        const category = values.category.startsWith("builtin:") ? values.category.slice("builtin:".length) : values.category;
        await productsApi.saveWebsiteDefault(websiteSlug, { ...payload, category });
      } else if (productId) {
        await productsApi.updateProduct(productId, artworkOnly ? {
          ...imageChanges,
          ...(changedMedia ? { mediaOverrides: mediaChanges } : {}),
        } : payload);
      } else await productsApi.createProduct(payload);
      Toast.fire({ icon: "success", iconColor: "#34d399", title: isEdit ? "Product updated" : "Product added" });
      router.push("/products");
    } catch (err) {
      Swal.fire({ title: "Could not save the product", text: errorText(err, "Please try again."), icon: "error" });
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
        <Link href="/products" className="text-[12px] font-semibold text-[#166b40] hover:underline">
          ← Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-100px)] w-full bg-[#fbfbfa] text-[#18233b]">
      <div className="px-[18px] pb-[24px] pt-[14px]">
        {/* HEADER */}
        <div className="mb-[14px] flex flex-wrap items-center justify-between gap-3 border-b-[2px] border-[#293681] pb-[10px]">
          <div className="min-w-0">
            <Link href="/products" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6c7587] hover:text-[#166b40]">
              <ArrowLeft className="h-3.5 w-3.5" /> Products
            </Link>
            <h1 className="mt-0.5 truncate text-[22px] font-semibold leading-[1.15] tracking-[-0.018em] text-[#23471d]">
              {isEdit ? `Edit: ${values.title || "Product"}` : "Add Product"}
            </h1>
            {websiteSlug && (
              <p className="mt-0.5 text-[11.5px] font-semibold text-amber-800">
                Website default: the website shows it as it is now. Saving adds it to the Products list with your changes, and then it
                can be ordered online.
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEdit && values.isActive && (
              <a
                href={`${PUBLIC_SITE_URL}/products/${slug || "#catalogue"}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-semibold text-[#414b5e] hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" /> View on website
              </a>
            )}
            <Link
              href="/products"
              className="inline-flex h-[34px] items-center rounded-[6px] border border-[#e5e6e2] bg-white px-3 text-[12px] font-semibold text-[#414b5e] hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={save}
              disabled={saving || pendingImageUploads > 0}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] bg-[#166b40] px-4 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#12593a] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              {isEdit ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* FORM */}
          <div className="min-w-0 space-y-4">
            <Section title="Basic details" hint="Name and category, shown on the product card and at the top of the product page.">
              <Field label="Product name" required>
                <TextInput value={values.title} onChange={set("title")} placeholder="e.g. Ayurvedic Massage Oil" maxLength={160} />
              </Field>
              <Field
                label="Category"
                required
                help={
                  selectedCategoryHidden
                    ? "This category is hidden on the website, so this product will not show until the category is visible again."
                    : "Also used for the filter buttons above the products (All Products, Therapy Oils, …)."
                }
              >
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1">
                    <SelectField value={values.category} options={categoryOptions} onChange={set("category")} />
                  </div>
                  <button
                    type="button"
                    onClick={addCategory}
                    className="inline-flex h-[35px] shrink-0 items-center gap-1 border border-[#0f766e] bg-[#f0fdf4] px-3 text-[11px] font-semibold text-[#0f766e] hover:bg-[#dcfce7]"
                  >
                    <Plus className="h-3.5 w-3.5" /> New category
                  </button>
                </div>
              </Field>
              <Field label="Short description (card)" help="1–2 short lines under the name on the product card.">
                <Textarea
                  value={values.shortDescription}
                  onChange={set("shortDescription")}
                  placeholder="e.g. Traditional herbal oils for abhyanga and external use."
                  rows={2}
                  maxLength={300}
                />
              </Field>
            </Section>

            <Section
              title="Images"
              hint="Best size: 1200 × 900 px (4:3), WebP or JPG. Keep the product in the centre — the product page crops the sides to a square."
            >
              <Field label="Main image" required help="Shown on the card and as the first picture on the product page.">
                <ImageUploadField value={values.image} onChange={set("image")} upload={uploadApi.productImage} onUploadingChange={trackImageUpload} />
              </Field>
              <Field label="Image description (alt text)" help="Describes the picture for search engines and screen readers. Leave empty to use the product name.">
                <TextInput value={values.imageAlt} onChange={set("imageAlt")} placeholder="e.g. Bottle of Ayurvedic massage oil with herbs" maxLength={300} />
              </Field>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Field label="Product image 2" help="Optional. Another view of the product (pack, label, texture…).">
                  <ImageUploadField value={values.galleryImage1} onChange={set("galleryImage1")} upload={uploadApi.productImage} onUploadingChange={trackImageUpload} />
                </Field>
                <Field label="Product image 3" help="Optional. A related image, e.g. the product in use.">
                  <ImageUploadField value={values.galleryImage2} onChange={set("galleryImage2")} upload={uploadApi.productImage} onUploadingChange={trackImageUpload} />
                </Field>
                <Field label="Product image 4" help="Optional. One more picture, e.g. ingredients or the back of the pack.">
                  <ImageUploadField value={values.galleryImage3} onChange={set("galleryImage3")} upload={uploadApi.productImage} onUploadingChange={trackImageUpload} />
                </Field>
              </div>
              <Field
                label="Product video"
                help="Optional. Upload an MP4 / WebM video (keep it short and small, under about 20 MB) or paste a YouTube link. It shows below the pictures on the product page."
              >
                <VideoUploadField value={values.video} onChange={set("video")} />
              </Field>
            </Section>

            <Section title="Product page images and icons" hint="Upload replacements for this product. Transparent 128 × 128 px images work well for icons.">
              <ProductMediaEditor
                values={values.mediaOverrides}
                onChange={(slot, url) => setValues((current) => ({
                  ...current,
                  mediaOverrides: { ...current.mediaOverrides, [slot]: url },
                }))}
                onUploadingChange={trackImageUpload}
              />
            </Section>

            <Section title="Product page details" hint="Price and details shown on the product page next to the images.">
              <Field label="Full description" help="Paragraph under the price on the product page. Leave empty to repeat the short description.">
                <Textarea
                  value={values.description}
                  onChange={set("description")}
                  placeholder="e.g. An Ayurvedic oil preparation for external massage. Ask our team about the formulation, pack options and availability."
                  rows={3}
                  maxLength={2000}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Field label="Product type" help="Hidden when empty.">
                  <TextInput value={values.productType} onChange={set("productType")} placeholder="e.g. External-use oil" maxLength={120} />
                </Field>
                <Field label="Pack options">
                  <TextInput value={values.packOptions} onChange={set("packOptions")} placeholder={POPUP_DEFAULTS.packOptions} maxLength={300} />
                </Field>
                <Field label="Availability">
                  <TextInput value={values.availability} onChange={set("availability")} placeholder={POPUP_DEFAULTS.availability} maxLength={200} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Field label="Selling price (₹)" help="What the customer pays. Leave empty for “price on request” (no Add to Cart).">
                  <TextInput value={values.price} onChange={set("price")} placeholder="e.g. 450" maxLength={9} />
                </Field>
                <Field label="MRP / original price (₹)" help="Shown struck through. Discount % is worked out automatically.">
                  <TextInput value={values.mrp} onChange={set("mrp")} placeholder="e.g. 600" maxLength={9} />
                </Field>
              </div>
              <Field label="Product information" help={`Text inside the "Product information" box. Leave empty for the standard text.`}>
                <Textarea value={values.productInfo} onChange={set("productInfo")} placeholder={POPUP_DEFAULTS.productInfo} rows={3} maxLength={3000} />
              </Field>
              <Field label="Directions & precautions" help={`Text inside the "Directions & precautions" box. Leave empty for the standard text.`}>
                <Textarea value={values.directions} onChange={set("directions")} placeholder={POPUP_DEFAULTS.directions} rows={3} maxLength={3000} />
              </Field>
              <Field label="Note (green box)" help="One line per line, e.g. a second line “For external use only.” for oils.">
                <Textarea value={values.usageNotes} onChange={set("usageNotes")} placeholder={POPUP_DEFAULTS.usageNotes} rows={2} maxLength={1000} />
              </Field>
            </Section>

            <Section
              title="Specifications & Usage Guide"
              hint="Shown on the product detail page under 'Product Specifications & Usage Guide' (How to Use, Key Ingredients, Precautions, Specifications table)."
            >
              <Field
                label="Usage Guide Artwork"
                help="Upload one portrait image. Width 600 px, height 1200 px. Leave blank to use the default artwork."
              >
                <ImageUploadField
                  value={values.guideImage}
                  onChange={set("guideImage")}
                  upload={uploadApi.productImage}
                  onUploadingChange={trackImageUpload}
                />
              </Field>

              <div className="space-y-3">
                <FieldLabel>How to Use</FieldLabel>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Step 1</label>
                    <TextInput
                      value={values.howToStep1}
                      onChange={set("howToStep1")}
                      placeholder="e.g. Take 20–30 ml (2–3 tablespoons)"
                      maxLength={300}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Step 2</label>
                    <TextInput
                      value={values.howToStep2}
                      onChange={set("howToStep2")}
                      placeholder="e.g. Mix with 100–150 ml of water"
                      maxLength={300}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Step 3</label>
                    <TextInput
                      value={values.howToStep3}
                      onChange={set("howToStep3")}
                      placeholder="e.g. Consume twice daily (morning & evening)"
                      maxLength={300}
                    />
                  </div>
                </div>
                <Field
                  label="Additional How to Use steps"
                  help="Enter one step per line. These appear after the first three steps."
                >
                  <Textarea
                    value={values.additionalHowToSteps}
                    onChange={set("additionalHowToSteps")}
                    placeholder="Enter additional steps in order"
                    rows={3}
                    maxLength={3000}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Field
                  label="Key Ingredients"
                  help="One ingredient per line, e.g. Amla (Emblica officinalis)"
                >
                  <Textarea
                    value={values.keyIngredients}
                    onChange={set("keyIngredients")}
                    placeholder={`Amla (Emblica officinalis)\nHaritaki (Terminalia chebula)\nBibhitaki (Terminalia bellirica)`}
                    rows={4}
                    maxLength={1500}
                  />
                </Field>

                <Field
                  label="Precautions"
                  help="One precaution point per line"
                >
                  <Textarea
                    value={values.precautions}
                    onChange={set("precautions")}
                    placeholder={`Consult a healthcare professional if you are under any medication or have a medical condition.\nPregnant or breastfeeding women should take advice from a healthcare professional before use.\nDo not exceed the recommended daily serving.\nStore in a cool, dry place away from direct sunlight.`}
                    rows={4}
                    maxLength={2000}
                  />
                </Field>
              </div>

              <div>
                <FieldLabel>Product Specifications Table</FieldLabel>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Net Quantity</label>
                    <TextInput
                      value={values.netQuantity}
                      onChange={set("netQuantity")}
                      placeholder="e.g. 750 ml or 60 Tablets"
                      maxLength={120}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Formulation Type</label>
                    <TextInput
                      value={values.formulationType}
                      onChange={set("formulationType")}
                      placeholder="e.g. Classical Ayurvedic Formulation or Tablet"
                      maxLength={160}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Manufacturer / Marketer</label>
                    <TextInput
                      value={values.manufacturer}
                      onChange={set("manufacturer")}
                      placeholder="e.g. As per product label"
                      maxLength={200}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Shelf Life</label>
                    <TextInput
                      value={values.shelfLife}
                      onChange={set("shelfLife")}
                      placeholder="e.g. 24 months / As per product label"
                      maxLength={120}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Batch No. / Mfg. / Expiry</label>
                    <TextInput
                      value={values.batchExpiry}
                      onChange={set("batchExpiry")}
                      placeholder="e.g. Available on bottle label"
                      maxLength={160}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#6c7587]">Country of Origin</label>
                    <TextInput
                      value={values.countryOfOrigin}
                      onChange={set("countryOfOrigin")}
                      placeholder="e.g. India"
                      maxLength={120}
                    />
                  </div>
                </div>
              </div>
              <Field label="Additional product specifications" help="Enter one Label: Value pair per line. These rows appear after Country of Origin.">
                <Textarea
                  value={values.additionalSpecifications}
                  onChange={set("additionalSpecifications")}
                  placeholder={"Packaging: Glass bottle\nStorage: Keep in a cool, dry place"}
                  rows={4}
                  maxLength={3000}
                />
              </Field>
            </Section>

            <Section
              title="Benefits, rating & About picture"
              hint="Leave benefits blank to use the product's existing highlights. A blank rating hides the rating row."
            >
              <Field
                label="Benefits"
                help="One per line. The first three are the badges under the product name (keep those short, about 18 characters); all of them show in the Benefits tab."
              >
                <Textarea
                  value={values.benefits}
                  onChange={set("benefits")}
                  placeholder={"e.g.\nHealthy Digestion\nBowel Regularity\nNatural Detox"}
                  rows={4}
                  maxLength={1500}
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Rating (out of 5)" help="Real reviews only. Empty or 0 hides the rating row.">
                  <TextInput value={values.rating} onChange={set("rating")} placeholder="e.g. 4.8" maxLength={4} />
                </Field>
                <Field label="Number of reviews">
                  <TextInput value={values.reviewCount} onChange={set("reviewCount")} placeholder="e.g. 120" maxLength={9} />
                </Field>
                <Field label="Happy customers" help="Shown next to the rating.">
                  <TextInput value={values.happyCustomers} onChange={set("happyCustomers")} placeholder="e.g. 10,000+" maxLength={60} />
                </Field>
              </div>
              <Field label="About picture" help="Upload a landscape image for the About tab. Leave blank to use the product’s default artwork.">
                <ImageUploadField value={values.aboutImage} onChange={set("aboutImage")} upload={uploadApi.productImage} onUploadingChange={trackImageUpload} />
              </Field>
            </Section>

            <Section title="Visibility">
              <div className="flex flex-wrap items-start gap-8">
                <div>
                  <FieldLabel>Show on website</FieldLabel>
                  <div className="flex items-center gap-2">
                    <Toggle checked={values.isActive} onChange={set("isActive")} />
                    <span className={`text-[12px] font-semibold ${values.isActive ? "text-[#16a34a]" : "text-[#dc2626]"}`}>
                      {values.isActive ? "Visible" : "Hidden"}
                    </span>
                  </div>
                </div>
                <div className="w-[160px]">
                  <Field label="Display order" help="Lower numbers show first.">
                    <TextInput value={values.order} onChange={set("order")} placeholder="Auto" maxLength={4} hideLimit />
                  </Field>
                </div>
                {slug && (
                  <div>
                    <FieldLabel>Product ID (slug)</FieldLabel>
                    <p className="font-mono text-[11px] text-[#6c7587]">{slug}</p>
                  </div>
                )}
              </div>
            </Section>
          </div>

          {/* LIVE PREVIEW */}
          <aside className="min-w-0">
            <div className="rounded-[8px] border border-[#e8e5df] bg-white p-4 xl:sticky xl:top-4">
              <p className="mb-3 text-[13px] font-semibold text-[#23471d]">Live preview</p>
              <ProductPreview values={{ ...values, categoryName }} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
