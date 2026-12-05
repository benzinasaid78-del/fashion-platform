// DEMO DATA ONLY. The store, people, orders and figures below are fictional.
import type { Category, Color, Order, OrderStatus, Product, Promotion, Silhouette, StockAdjustment, Store } from "./types";

const STORE = "store_demo";

export const stores: Store[] = [
  {
    id: STORE,
    slug: "maren",
    name: "MAREN",
    currency: "EUR",
    locale: "en-IE",
    tagline: "Ropa pensada para cada día.",
    email: "hello@example.com",
    phone: "+34 000 000 000",
    address: "Demo address, Spain",
    social: { instagram: "", facebook: "", tiktok: "" },
    colors: { ink: "#171614", paper: "#f7f4ef", accent: "#cdbfa9" },
    hero: { eyebrow: "Invierno 2026", title: "La estación serena", text: "Lana, sastrería suave y tonos neutros.", cta: "Ver mujer", categorySlug: "women" },
    promo: { title: "Rebajas de temporada", text: "Prendas seleccionadas, hasta agotar existencias.", categorySlug: "sale" },
    featuredCategorySlugs: ["women", "men", "shoes", "accessories"],
  },
];

const tree: [string, string, string[]][] = [
  ["women", "Women", ["Dresses", "Tops", "Trousers", "Jeans", "Jackets", "Skirts", "Knitwear"]],
  ["men", "Men", ["T-shirts", "Shirts", "Trousers", "Jeans", "Jackets", "Sweatshirts", "Knitwear"]],
  ["kids", "Kids", ["Tops", "Trousers", "Jackets"]],
  ["shoes", "Shoes", ["Sneakers", "Formal shoes", "Boots", "Sandals"]],
  ["accessories", "Accessories", ["Bags", "Belts", "Hats", "Watches"]],
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const categories: Category[] = tree.flatMap(([slug, name, subs], i) => [
  { id: slug, storeId: STORE, parentId: null, name, slug, order: i },
  ...subs.map((sub, j) => ({ id: `${slug}-${slugify(sub)}`, storeId: STORE, parentId: slug, name: sub, slug: `${slug}-${slugify(sub)}`, order: j })),
]);

const C = {
  black: { name: "Black", hex: "#1d1c1a" },
  white: { name: "White", hex: "#fbfaf7" },
  beige: { name: "Beige", hex: "#cbb99c" },
  camel: { name: "Camel", hex: "#a98258" },
  grey: { name: "Grey", hex: "#8d8a85" },
  navy: { name: "Navy", hex: "#2b3347" },
  olive: { name: "Olive", hex: "#6b6a4a" },
} satisfies Record<string, Color>;

const ADULT = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS = ["4Y", "6Y", "8Y", "10Y"];
const SHOE = ["37", "38", "39", "40", "41", "42", "43"];
const ONE = ["One size"];

type Row = [name: string, category: string, silhouette: Silhouette, price: number, sale: number | null, colors: (keyof typeof C)[], sizes: string[], flags: string];

// flags: f = featured, n = new arrival, o = sold out, d = draft
const rows: Row[] = [
  ["Wool Wrap Coat", "women-jackets", "jacket", 189, null, ["camel", "black"], ADULT, "fn"],
  ["Bias Midi Dress", "women-dresses", "dress", 79, null, ["black", "beige"], ADULT, "f"],
  ["Ribbed Knit Sweater", "women-knitwear", "knit", 59, 41.3, ["beige", "grey", "white"], ADULT, "n"],
  ["Pleated Midi Skirt", "women-skirts", "skirt", 55, null, ["olive", "black"], ADULT, "n"],
  ["Wide-Leg Trousers", "women-trousers", "trousers", 65, null, ["black", "camel"], ADULT, "f"],
  ["Silk-Touch Blouse", "women-tops", "shirt", 49, 34, ["white", "navy"], ADULT, ""],
  ["Basic T-Shirt", "men-t-shirts", "tee", 19, null, ["black", "white", "beige"], ADULT, "f"],
  ["Oxford Shirt", "men-shirts", "shirt", 45, null, ["white", "navy"], ADULT, ""],
  ["Straight Jeans", "men-jeans", "trousers", 69, 48, ["navy", "black"], ADULT, ""],
  ["Overshirt Jacket", "men-jackets", "jacket", 95, null, ["olive", "camel"], ADULT, "n"],
  ["Merino Crew Neck", "men-knitwear", "knit", 75, null, ["grey", "navy", "camel"], ADULT, "f"],
  ["Heavy Sweatshirt", "men-sweatshirts", "knit", 49, null, ["grey", "black"], ADULT, "o"],
  ["Kids Puffer Jacket", "kids-jackets", "jacket", 45, null, ["navy", "olive"], KIDS, "n"],
  ["Kids Cotton Tee", "kids-tops", "tee", 12, 9, ["white", "beige"], KIDS, ""],
  ["Leather Sneakers", "shoes-sneakers", "shoe", 89, null, ["white", "black"], SHOE, "f"],
  ["Chelsea Boots", "shoes-boots", "shoe", 129, 99, ["black", "camel"], SHOE, ""],
  ["Structured Tote", "accessories-bags", "bag", 99, null, ["black", "camel", "beige"], ONE, "fn"],
  ["Leather Belt", "accessories-belts", "belt", 35, null, ["black", "camel"], ONE, ""],
  ["Felt Hat", "accessories-hats", "hat", 39, null, ["camel", "black"], ONE, "n"],
  ["Minimal Watch", "accessories-watches", "watch", 119, null, ["black", "beige"], ONE, "d"],
];

export const products: Product[] = rows.map(([name, categoryId, silhouette, price, salePrice, colorKeys, sizes, flags], i) => {
  const colors = colorKeys.map((k) => C[k]);
  const sku = `MRN-${String(i + 1).padStart(4, "0")}`;
  return {
    id: `p${i + 1}`,
    storeId: STORE,
    slug: slugify(name),
    name,
    brand: i % 3 === 0 ? "Maren Studio" : "Maren",
    description: `${name} with a clean cut and a soft finish. Designed to be worn often and combined easily. (Sample description.)`,
    sku,
    categoryId,
    price,
    salePrice,
    status: flags.includes("d") ? "draft" : "active",
    featured: flags.includes("f"),
    isNew: flags.includes("n"),
    unitsSold: (i * 37) % 91 + 6,
    createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
    silhouette,
    images: [],
    colors,
    sizes,
    variants: colors.flatMap((color, c) =>
      sizes.map((size, s) => ({
        id: `${sku}-${c}-${s}`,
        color: color.name,
        size,
        // deterministic spread that includes sold-out combinations
        stock: flags.includes("o") ? 0 : (i * 5 + c * 7 + s * 3) % 11,
      })),
    ),
  };
});

const people: [string, string][] = [["Demo Customer A", "Madrid"], ["Demo Customer B", "Barcelona"], ["Demo Customer C", "Valencia"], ["Demo Customer D", "Sevilla"]];
const statuses: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "delivered", "cancelled"];

export const orders: Order[] = Array.from({ length: 14 }, (_, i) => {
  const lines = Array.from({ length: (i % 3) + 1 }, (_, j) => {
    const p = products[(i * 3 + j * 5) % 19];
    const v = p.variants[(i + j) % p.variants.length];
    return { productId: p.id, name: p.name, color: v.color, size: v.size, quantity: ((i + j) % 2) + 1, unitPrice: p.salePrice ?? p.price };
  });
  const [name, city] = people[i % people.length];
  return {
    id: `o${i + 1}`,
    storeId: STORE,
    number: `#${1042 - i}`,
    customer: { name, city, email: `customer${(i % 4) + 1}@example.com` },
    lines,
    status: statuses[i % statuses.length],
    createdAt: new Date(Date.UTC(2026, 11, 3 - Math.floor(i / 2), 10 + (i % 8))).toISOString(),
  };
});

export const promotions: Promotion[] = [
  { id: "pr1", storeId: STORE, name: "Mid-season sale", percent: 30, startsOn: "2026-11-15", endsOn: "2026-12-15", scope: "Selected products" },
  { id: "pr2", storeId: STORE, name: "Winter clearance", percent: 40, startsOn: "2027-01-07", endsOn: "2027-02-15", scope: "Outerwear" },
];

export const adjustments: StockAdjustment[] = [
  { id: "a1", storeId: STORE, productName: "Basic T-Shirt", color: "Black", size: "M", change: 12, reason: "Supplier delivery", createdAt: "2026-12-03T09:20:00Z" },
  { id: "a2", storeId: STORE, productName: "Wool Wrap Coat", color: "Camel", size: "S", change: -1, reason: "Damaged item", createdAt: "2026-12-02T16:05:00Z" },
  { id: "a3", storeId: STORE, productName: "Leather Sneakers", color: "White", size: "40", change: 6, reason: "Supplier delivery", createdAt: "2026-12-01T11:40:00Z" },
];
