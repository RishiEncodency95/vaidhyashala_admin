"use client";

import { useParams } from "next/navigation";
import ProductForm from "@/components/products/ProductForm";

/** One of the website's built-in products, not saved in the list yet: saving it adds it with these edits */
export default function EditWebsiteProductPage() {
  const { slug } = useParams<{ slug: string }>();
  return <ProductForm key={slug} websiteSlug={slug} />;
}
