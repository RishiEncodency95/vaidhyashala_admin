"use client";

import { useParams } from "next/navigation";
import BannerForm from "@/components/home-banners/BannerForm";

export default function EditHomeBannerPage() {
  const { id } = useParams<{ id: string }>();
  return <BannerForm key={id} bannerId={id} />;
}
