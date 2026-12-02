import { api } from "./api";
import type { Home1Publish, Home1Seo } from "./home1Api";

/** Home 2 = website "/home". Backend: /api/cms/home2 */

export const HOME2_SECTION_KEYS = [
  "hero",
  "highlights",
  "carePillars",
  "approach",
  "concerns",
  "products",
  "appointment",
  "faq",
  "cta",
] as const;
export type Home2SectionKey = (typeof HOME2_SECTION_KEYS)[number];

/** Each section: its own fields, an isActive switch and (for list sections) an items array */
export type Home2Section = Record<string, unknown> & { isActive?: boolean; items?: Array<Record<string, unknown>> };
export type Home2Sections = Record<Home2SectionKey, Home2Section>;

export interface Home2Page {
  _id: string;
  sections: Home2Sections;
  seo: Home1Seo;
  publish: Home1Publish;
  updatedAt: string;
}

export type AppointmentStatus = "new" | "contacted" | "confirmed" | "cancelled";

export type AppointmentSource = "home2" | "consultation" | "panchakarma";

export interface AppointmentRequest {
  _id: string;
  source: AppointmentSource;
  service: string;
  serviceLabel: string;
  preferredDate?: string;
  preferredTime?: string;
  consent?: boolean;
  consultationType?: "clinic" | "online";
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  status: AppointmentStatus;
  adminNote?: string;
  createdAt: string;
}

/** One slide of the Home page hero (Content Management → Home Banners) */
export interface HomeBanner {
  _id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  titleHighlight: string;
  subtitle: string;
  primaryButtonLabel: string;
  /** Empty or "#consultation" opens the consultation form */
  primaryButtonLink: string;
  secondaryButtonLabel: string;
  secondaryButtonLink: string;
  image: string;
  /** Picture for phones; the main image is used when empty */
  mobileImage: string;
  imageAlt: string;
  isActive: boolean;
  /** ISO date-time; null = no limit */
  startAt: string | null;
  endAt: string | null;
  order: number;
  updatedAt?: string;
}

export type HomeBannerInput = Partial<Omit<HomeBanner, "_id" | "order" | "updatedAt">>;

const BASE = "/cms/home2";

export const home2Api = {
  getPage: () => api.get<Home2Page>(BASE),
  getDefaults: () => api.get<{ sections: Home2Sections; seo: Home1Seo }>(`${BASE}/defaults`),
  updateSection: (section: Home2SectionKey, data: Home2Section) => api.put<Home2Section>(`${BASE}/sections/${section}`, data),
  updateSeo: (data: Partial<Home1Seo>) => api.put<Home1Seo>(`${BASE}/seo`, data),
  updatePublish: (data: Partial<Home1Publish>) => api.put<Home1Publish>(`${BASE}/publish`, data),

  listBanners: () => api.get<HomeBanner[]>(`${BASE}/banners`),
  getBanner: (id: string) => api.get<HomeBanner>(`${BASE}/banners/${id}`),
  createBanner: (data: HomeBannerInput) => api.post<HomeBanner>(`${BASE}/banners`, data),
  updateBanner: (id: string, data: HomeBannerInput) => api.put<HomeBanner>(`${BASE}/banners/${id}`, data),
  deleteBanner: (id: string) => api.delete<{ deleted: boolean }>(`${BASE}/banners/${id}`),
  /** All banner ids in their new order */
  reorderBanners: (ids: string[]) => api.put<HomeBanner[]>(`${BASE}/banners/reorder`, { ids }),

  listAppointments: (query: { status?: AppointmentStatus | ""; source?: AppointmentSource | ""; q?: string; page?: number; limit?: number } = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => v !== undefined && v !== "" && params.set(k, String(v)));
    const qs = params.toString();
    return api.get<{
      items: AppointmentRequest[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      counts: Partial<Record<AppointmentStatus, number>>;
    }>(`${BASE}/appointments${qs ? `?${qs}` : ""}`);
  },
  updateAppointment: (id: string, data: { status?: AppointmentStatus; adminNote?: string }) =>
    api.patch<AppointmentRequest>(`${BASE}/appointments/${id}`, data),
  deleteAppointment: (id: string) => api.delete<{ deleted: boolean }>(`${BASE}/appointments/${id}`),
};
