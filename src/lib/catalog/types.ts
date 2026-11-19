/** Money is always stored and passed around as integer paise (₹1 = 100 paise). */
export type Paise = number;

export type CategorySlug = "masala" | "milk" | "oils" | "jewels" | "silks" | (string & {});

export type DeliveryMode = "STANDARD" | "COLD_CHAIN" | "INSURED" | "IN_STORE_ONLY";

export interface AttributeField {
  key: string;
  label: string;
  /** Required before a product in this category can be published. */
  required?: boolean;
}

export interface Category {
  id?: string;
  slug: CategorySlug;
  name: string;
  tagline: string;
  description: string;
  /** Maps to a colour theme in `categoryThemes`. */
  themeKey: CategorySlug;
  imageUrl: string;
  imageAlt: string;
  deliveryMode: DeliveryMode;
  attributeSchema: AttributeField[];
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  alt: string;
}

export interface Variant {
  id: string;
  sku: string;
  name: string;
  priceInPaise: Paise;
  compareAtInPaise?: Paise;
  weightGrams?: number;
  volumeMl?: number;
  /** Units currently available to buy (on hand minus reserved). */
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: CategorySlug;
  subcategory?: string;
  shortDescription: string;
  description: string;
  gstRateBps: number;
  requiresColdChain?: boolean;
  attributes: Record<string, string>;
  images: ProductImage[];
  variants: Variant[];
  isDemo: boolean;
  refillEligible?: boolean;
  deliveryNote?: string;
  seoTitle?: string;
  seoDescription?: string;
  relatedSlugs?: string[];
  createdAt: string;
}

export interface Collection {
  slug: string;
  title: string;
  blurb: string;
  imageUrl: string;
  imageAlt: string;
  href: string;
  productSlugs: string[];
}

export interface KioskOilPrice {
  oilType: OilType;
  pricePerLitreInPaise: Paise;
  available: boolean;
}

export type OilType = "groundnut" | "sunflower" | "coconut" | "sesame";

export interface Kiosk {
  code: string;
  name: string;
  city: string;
  state: string;
  addressLine: string;
  hours: string;
  status: "DEMO" | "PLANNED" | "ACTIVE" | "OFFLINE";
  latitude?: number;
  longitude?: number;
  oils: KioskOilPrice[];
}

export type SortKey = "featured" | "price-asc" | "price-desc" | "newest" | "name";

export interface ProductQuery {
  category?: string;
  q?: string;
  sort?: SortKey;
  minPrice?: Paise;
  maxPrice?: Paise;
}
