import { api } from "./api";

/** Products page catalogue. Backend: /api/cms/products (page texts are /api/cms/pages/products) */

export interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
  order: number;
  isActive: boolean;
  productCount?: number;
}

export interface Product {
  mediaOverrides?: Record<string, string>;
  _id: string;
  title: string;
  slug: string;
  category: Pick<ProductCategory, "_id" | "name" | "slug" | "isActive"> | null;
  shortDescription: string;
  description: string;
  productType: string;
  packOptions: string;
  availability: string;
  price: number;
  mrp: number;
  productInfo: string;
  directions: string;
  usageNotes: string;
  image: string;
  imageAlt: string;
  galleryImage1: string;
  galleryImage2: string;
  galleryImage3: string;
  /** Uploaded video URL or YouTube link (empty = none) */
  video?: string;
  howToStep1?: string;
  howToStep2?: string;
  howToStep3?: string;
  additionalHowToSteps?: string;
  guideImage?: string;
  keyIngredients?: string;
  precautions?: string;
  netQuantity?: string;
  formulationType?: string;
  manufacturer?: string;
  shelfLife?: string;
  batchExpiry?: string;
  countryOfOrigin?: string;
  additionalSpecifications?: string;
  /** One per line: badges under the product name (first three) and the Benefits tab */
  benefits?: string;
  /** Out of 5; 0 hides the rating row */
  rating?: number;
  reviewCount?: number;
  happyCustomers?: string;
  /** Picture beside the About text */
  aboutImage?: string;
  isActive: boolean;
  order: number;
}

export type ProductInput = Partial<Omit<Product, "_id" | "category">> & { title: string; category: string };

/** One of the website's built-in products not in the list yet: the website shows it as it is until it is saved here */
export type WebsiteDefaultProduct = Omit<Product, "_id" | "category" | "isActive"> & {
  /** Slug of its built-in category */
  category: string;
  categoryName: string;
};
export type ProductCategoryInput = { name: string; slug?: string; order?: number; isActive?: boolean };

const BASE = "/cms/products";

export const productsApi = {
  listCategories: () => api.get<ProductCategory[]>(`${BASE}/categories`),
  createCategory: (data: ProductCategoryInput) => api.post<ProductCategory>(`${BASE}/categories`, data),
  updateCategory: (id: string, data: Partial<ProductCategoryInput>) => api.put<ProductCategory>(`${BASE}/categories/${id}`, data),
  deleteCategory: (id: string) => api.delete<{ deleted: boolean }>(`${BASE}/categories/${id}`),

  listProducts: () => api.get<{ items: Product[]; total: number }>(BASE),
  getProduct: (id: string) => api.get<Product>(`${BASE}/${id}`),
  /** Adds the website's built-in products and categories that are not in the database yet */
  importDefaults: () => api.post<{ categoriesCreated: number; productsCreated: number }>(`${BASE}/import-defaults`),
  /** The website's built-in products not in the list (shown on the website as they are) */
  listWebsiteDefaults: () => api.get<WebsiteDefaultProduct[]>(`${BASE}/website-defaults`),
  /** Saves one of them into the list with these values; `category` may be its built-in category's slug */
  saveWebsiteDefault: (slug: string, data: ProductInput) => api.post<Product>(`${BASE}/website-defaults/${encodeURIComponent(slug)}`, data),
  createProduct: (data: ProductInput) => api.post<Product>(BASE, data),
  updateProduct: (id: string, data: Partial<ProductInput>) => api.put<Product>(`${BASE}/${id}`, data),
  deleteProduct: (id: string) => api.delete<{ deleted: boolean }>(`${BASE}/${id}`),
};
