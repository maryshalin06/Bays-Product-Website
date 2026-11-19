import type { Category, Collection, Kiosk, Product } from "./types";

/**
 * DEMO DATA — NOT REAL INVENTORY OR PRICING.
 * Product names, prices, stock and attributes below are placeholders so the
 * storefront can be developed and reviewed. Images are crops of the concept
 * artwork in the Bay's branding kit. Every product is flagged `isDemo`.
 * This module is only read through `repo.ts`; swap that file's internals for
 * Prisma queries once the database is generated and migrated.
 */

const IMG = "/brand/reference";

export const categories: Category[] = [
  {
    slug: "masala",
    name: "Masala",
    tagline: "Spices and seasonings",
    description: "Pantry staples for everyday cooking and celebration feasts.",
    themeKey: "masala",
    imageUrl: `${IMG}/board-masala.png`,
    imageAlt: "Bay's turmeric powder pouch in turmeric yellow and chilli red",
    deliveryMode: "STANDARD",
    sortOrder: 1,
    attributeSchema: [
      { key: "ingredients", label: "Ingredients", required: true },
      { key: "allergens", label: "Allergen information", required: true },
      { key: "nutrition", label: "Nutritional information" },
      { key: "batch", label: "Batch number" },
      { key: "expiry", label: "Best before / expiry", required: true },
    ],
  },
  {
    slug: "milk",
    name: "Milk",
    tagline: "Fresh dairy",
    description: "Fresh milk and dairy, delivered cold to serviceable areas.",
    themeKey: "milk",
    imageUrl: `${IMG}/board-milk.png`,
    imageAlt: "Bay's fresh milk in a glass bottle with a green cap",
    deliveryMode: "COLD_CHAIN",
    sortOrder: 2,
    attributeSchema: [
      { key: "storage", label: "Storage", required: true },
      { key: "refrigeration", label: "Refrigeration requirement", required: true },
      { key: "expiry", label: "Use by", required: true },
      { key: "serviceableAreas", label: "Serviceable delivery areas", required: true },
    ],
  },
  {
    slug: "oils",
    name: "Oils",
    tagline: "Edible cooking oils",
    description: "Everyday cooking oils, with refill options at participating kiosks.",
    themeKey: "oils",
    imageUrl: `${IMG}/board-oils.png`,
    imageAlt: "Bay's cold pressed groundnut oil bottle with a cream label",
    deliveryMode: "STANDARD",
    sortOrder: 3,
    attributeSchema: [
      { key: "oilType", label: "Oil type", required: true },
      { key: "packaging", label: "Packaging type", required: true },
      { key: "refillEligible", label: "Refill eligibility" },
      { key: "batch", label: "Batch and quality information" },
    ],
  },
  {
    slug: "jewels",
    name: "Jewels",
    tagline: "Jewellery and accessories",
    description: "Jewellery presented for gifting and celebrations.",
    themeKey: "jewels",
    imageUrl: `${IMG}/board-jewels.png`,
    imageAlt: "Gold necklace and earring set in a burgundy Bay's gift box",
    deliveryMode: "INSURED",
    sortOrder: 4,
    attributeSchema: [
      { key: "material", label: "Material", required: true },
      { key: "weight", label: "Weight", required: true },
      { key: "dimensions", label: "Dimensions" },
      { key: "finish", label: "Finish" },
      { key: "stones", label: "Stone details" },
      { key: "certification", label: "Certification / hallmark" },
    ],
  },
  {
    slug: "silks",
    name: "Silks",
    tagline: "Sarees and textiles",
    description: "Sarees and traditional textiles, tagged and folded for gifting.",
    themeKey: "silks",
    imageUrl: `${IMG}/board-silks.png`,
    imageAlt: "Folded silk sarees in rose, gold and green with a Bay's tag",
    deliveryMode: "STANDARD",
    sortOrder: 5,
    attributeSchema: [
      { key: "fabric", label: "Fabric", required: true },
      { key: "weave", label: "Weave" },
      { key: "colour", label: "Colour", required: true },
      { key: "length", label: "Saree length", required: true },
      { key: "blouse", label: "Blouse piece" },
      { key: "care", label: "Care instructions", required: true },
    ],
  },
];

const DEMO_NOTE =
  "Demo listing: product details, pricing and availability are placeholders until the catalogue is confirmed.";

export const products: Product[] = [
  {
    id: "p_turmeric",
    slug: "turmeric-powder",
    name: "Turmeric Powder",
    categorySlug: "masala",
    subcategory: "Ground spices",
    shortDescription: "Rich aroma, pure goodness for everyday cooking.",
    description:
      "Ground turmeric for curries, dals, marinades and golden milk. " + DEMO_NOTE,
    gstRateBps: 500,
    attributes: { ingredients: "Turmeric" },
    images: [
      { url: `${IMG}/board-masala.png`, alt: "Bay's turmeric powder pouch with a bowl of turmeric" },
      { url: `${IMG}/masala.png`, alt: "Bay's turmeric powder pouch, alternate crop" },
    ],
    variants: [
      { id: "v_turmeric_100", sku: "BAY-MSL-TUR-100", name: "100 g", priceInPaise: 6500, weightGrams: 100, stock: 40 },
      { id: "v_turmeric_250", sku: "BAY-MSL-TUR-250", name: "250 g", priceInPaise: 14500, compareAtInPaise: 16000, weightGrams: 250, stock: 40 },
      { id: "v_turmeric_500", sku: "BAY-MSL-TUR-500", name: "500 g", priceInPaise: 27000, weightGrams: 500, stock: 25 },
    ],
    isDemo: true,
    relatedSlugs: ["cold-pressed-groundnut-oil", "fresh-milk"],
    createdAt: "2026-10-01T00:00:00Z",
  },
  {
    id: "p_milk",
    slug: "fresh-milk",
    name: "Fresh Milk",
    categorySlug: "milk",
    subcategory: "Milk",
    shortDescription: "Pure, nourishing, everyday.",
    description:
      "Fresh milk presented in a glass bottle. Delivery is limited to serviceable areas and requires refrigeration on arrival. " +
      DEMO_NOTE,
    gstRateBps: 0,
    attributes: {
      refrigeration: "Keep refrigerated",
    },
    images: [
      { url: `${IMG}/board-milk.png`, alt: "Bay's fresh milk in a glass bottle with a green cap" },
      { url: `${IMG}/milk.png`, alt: "Bay's fresh milk bottle, alternate crop" },
    ],
    variants: [
      { id: "v_milk_500", sku: "BAY-MLK-FRS-500", name: "500 ml", priceInPaise: 3500, volumeMl: 500, stock: 30 },
      { id: "v_milk_1000", sku: "BAY-MLK-FRS-1000", name: "1 L", priceInPaise: 6800, volumeMl: 1000, stock: 30 },
    ],
    isDemo: true,
    deliveryNote: "Cold-chain delivery. Available only in serviceable PIN codes, checked at checkout.",
    relatedSlugs: ["turmeric-powder"],
    createdAt: "2026-10-01T00:00:00Z",
  },
  {
    id: "p_groundnut",
    slug: "cold-pressed-groundnut-oil",
    name: "Cold Pressed Groundnut Oil",
    categorySlug: "oils",
    subcategory: "Cooking oils",
    shortDescription: "Pure, natural, nourishing groundnut oil.",
    description:
      "Groundnut oil for frying, tempering and everyday cooking. Refill eligible at participating Bay's refill kiosks. " +
      DEMO_NOTE,
    gstRateBps: 500,
    attributes: {
      oilType: "Groundnut",
      packaging: "Glass bottle",
      refillEligible: "Yes — at participating kiosks",
    },
    images: [
      { url: `${IMG}/board-oils.png`, alt: "Bay's cold pressed groundnut oil bottle" },
      { url: `${IMG}/oils.png`, alt: "Bay's groundnut oil bottle, alternate crop" },
      { url: `${IMG}/label.png`, alt: "Bay's groundnut oil shelf label" },
    ],
    variants: [
      { id: "v_gn_500", sku: "BAY-OIL-GNT-500", name: "500 ml", priceInPaise: 15000, volumeMl: 500, stock: 30 },
      { id: "v_gn_1000", sku: "BAY-OIL-GNT-1000", name: "1 L", priceInPaise: 28000, volumeMl: 1000, stock: 30 },
      { id: "v_gn_5000", sku: "BAY-OIL-GNT-5000", name: "5 L", priceInPaise: 135000, compareAtInPaise: 140000, volumeMl: 5000, stock: 10 },
    ],
    isDemo: true,
    refillEligible: true,
    relatedSlugs: ["turmeric-powder"],
    createdAt: "2026-10-02T00:00:00Z",
  },
  {
    id: "p_necklace",
    slug: "festive-necklace-set",
    name: "Festive Necklace & Earring Set",
    categorySlug: "jewels",
    subcategory: "Necklace sets",
    shortDescription: "Beauty that belongs to you.",
    description:
      "A necklace and earring set presented in a burgundy gift box. Material, weight, stone and hallmark details must be supplied and verified before this product is published. " +
      DEMO_NOTE,
    gstRateBps: 300,
    attributes: {},
    images: [
      { url: `${IMG}/board-jewels.png`, alt: "Gold necklace and earring set in a burgundy Bay's gift box" },
      { url: `${IMG}/jewels.png`, alt: "Bay's jewellery box, alternate crop" },
    ],
    variants: [
      { id: "v_nck_std", sku: "BAY-JWL-NCK-001", name: "Set", priceInPaise: 4999900, stock: 3 },
    ],
    isDemo: true,
    deliveryNote: "Insured delivery. Signature required on receipt.",
    relatedSlugs: ["festive-silk-saree"],
    createdAt: "2026-10-03T00:00:00Z",
  },
  {
    id: "p_saree",
    slug: "festive-silk-saree",
    name: "Festive Silk Saree",
    categorySlug: "silks",
    subcategory: "Sarees",
    shortDescription: "Tradition in every drape.",
    description:
      "A silk saree with a woven border, folded with a Bay's tag. Fabric, weave and care details must be supplied before this product is published. " +
      DEMO_NOTE,
    gstRateBps: 500,
    attributes: { colour: "Rose with gold border and forest green accents" },
    images: [
      { url: `${IMG}/board-silks.png`, alt: "Folded silk sarees in rose, gold and green with a Bay's tag" },
      { url: `${IMG}/silks.png`, alt: "Bay's silk saree presentation, alternate crop" },
    ],
    variants: [
      { id: "v_sar_std", sku: "BAY-SLK-SAR-001", name: "Saree", priceInPaise: 1249900, stock: 6 },
    ],
    isDemo: true,
    relatedSlugs: ["festive-necklace-set"],
    createdAt: "2026-10-03T00:00:00Z",
  },
];

export const collections: Collection[] = [
  {
    slug: "pantry-essentials",
    title: "Pantry Essentials",
    blurb: "Spices and oils for the everyday kitchen.",
    imageUrl: `${IMG}/board-masala.png`,
    imageAlt: "Bay's turmeric pouch",
    href: "/shop?category=masala",
    productSlugs: ["turmeric-powder", "cold-pressed-groundnut-oil"],
  },
  {
    slug: "fresh-everyday",
    title: "Fresh Everyday",
    blurb: "Dairy delivered cold to serviceable areas.",
    imageUrl: `${IMG}/board-milk.png`,
    imageAlt: "Bay's fresh milk bottle",
    href: "/shop?category=milk",
    productSlugs: ["fresh-milk"],
  },
  {
    slug: "traditional-jewellery",
    title: "Traditional Jewellery",
    blurb: "Gift-ready pieces for celebrations.",
    imageUrl: `${IMG}/board-jewels.png`,
    imageAlt: "Bay's jewellery gift box",
    href: "/shop?category=jewels",
    productSlugs: ["festive-necklace-set"],
  },
  {
    slug: "timeless-silks",
    title: "Timeless Silks",
    blurb: "Sarees with colour, weave and a story.",
    imageUrl: `${IMG}/board-silks.png`,
    imageAlt: "Bay's silk sarees",
    href: "/shop?category=silks",
    productSlugs: ["festive-silk-saree"],
  },
  {
    slug: "sustainable-oil-refills",
    title: "Sustainable Oil Refills",
    blurb: "Refill, reuse, reduce at participating kiosks.",
    imageUrl: `${IMG}/board-kiosk.png`,
    imageAlt: "Bay's oil refill station concept",
    href: "/refill",
    productSlugs: ["cold-pressed-groundnut-oil"],
  },
];

/**
 * Demo kiosks only. Locations are not confirmed, so they carry no
 * coordinates and are clearly labelled. No real machine is connected.
 */
export const kiosks: Kiosk[] = [
  {
    code: "DEMO-A",
    name: "Demo Kiosk A (concept)",
    city: "City to be confirmed",
    state: "State to be confirmed",
    addressLine: "Location pending — demonstration entry only",
    hours: "Hours to be confirmed",
    status: "DEMO",
    oils: [
      { oilType: "groundnut", pricePerLitreInPaise: 28000, available: true },
      { oilType: "sunflower", pricePerLitreInPaise: 16000, available: true },
      { oilType: "coconut", pricePerLitreInPaise: 32000, available: true },
      { oilType: "sesame", pricePerLitreInPaise: 52000, available: false },
    ],
  },
  {
    code: "DEMO-B",
    name: "Demo Kiosk B (concept)",
    city: "City to be confirmed",
    state: "State to be confirmed",
    addressLine: "Location pending — demonstration entry only",
    hours: "Hours to be confirmed",
    status: "DEMO",
    oils: [
      { oilType: "groundnut", pricePerLitreInPaise: 28000, available: true },
      { oilType: "sunflower", pricePerLitreInPaise: 16000, available: false },
      { oilType: "coconut", pricePerLitreInPaise: 32000, available: true },
      { oilType: "sesame", pricePerLitreInPaise: 52000, available: true },
    ],
  },
];
