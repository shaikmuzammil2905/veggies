export interface PdfCatalogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
}

export interface PdfCatalogProduct {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isFreshArrival: boolean;
  isTodaySpecial: boolean;
  primaryImage: string;
}

export const PDF_CATEGORIES: PdfCatalogCategory[] = [
  {
    id: "cat-vegetables",
    name: "VEGETABLES",
    slug: "vegetables",
    description:
      "Leafy vegetables, root vegetables, gourds, stems, pods and everyday fresh vegetables.",
    imageUrl: "/images/categories/leafy.jpg",
    displayOrder: 1,
  },
  {
    id: "cat-fruits",
    name: "FRUITS",
    slug: "fruits",
    description: "Farm-fresh seasonal, tropical, citrus, and orchard fruits.",
    imageUrl: "/images/categories/fruits.jpg",
    displayOrder: 2,
  },
  {
    id: "cat-exotics",
    name: "EXOTICS",
    slug: "exotics",
    description: "Specialty mushrooms, microgreens, imported herbs, and exotic produce.",
    imageUrl: "/images/categories/exotic.jpg",
    displayOrder: 3,
  },
];

const VEGETABLES_NAMES: string[] = [
  "Potato",
  "Sweet Potato",
  "Onion",
  "Red Onion",
  "Shallot",
  "Garlic",
  "Ginger",
  "Green Chilli",
  "Red Chilli",
  "Tomato",
  "Cherry Tomato",
  "Brinjal (Eggplant)",
  "Okra (Lady's Finger)",
  "Bottle Gourd",
  "Bitter Gourd",
  "Ridge Gourd",
  "Sponge Gourd",
  "Snake Gourd",
  "Ash Gourd",
  "Pumpkin",
  "Cucumber",
  "Radish",
  "Carrot",
  "Beetroot",
  "Turnip",
  "Yam",
  "Elephant Foot Yam",
  "Taro Root (Arbi)",
  "Raw Banana",
  "Raw Papaya",
  "Drumstick",
  "Green Peas",
  "French Beans",
  "Cluster Beans",
  "Broad Beans",
  "Cowpea",
  "Cabbage",
  "Cauliflower",
  "Knol-Khol (Kohlrabi)",
  "Capsicum (Green Bell Pepper)",
  "Red Bell Pepper",
  "Yellow Bell Pepper",
  "Green Amaranth",
  "Red Amaranth",
  "Spinach",
  "Fenugreek Leaves",
  "Coriander Leaves",
  "Mint Leaves",
  "Curry Leaves",
  "Drumstick Leaves",
  "Gongura (Sorrel Leaves)",
  "Moringa Leaves",
  "Mustard Greens",
  "Bathua Leaves",
  "Lettuce",
  "Spring Onion",
  "Leek",
  "Celery",
  "Parsley",
  "Dill Leaves",
  "Basil Leaves",
  "Broccoli",
  "Mushroom",
  "Corn",
  "Raw Jackfruit",
  "Ivy Gourd (Tindora)",
  "Pointed Gourd (Parwal)",
  "Chayote",
  "Colocasia Leaves",
  "Banana Flower",
  "Banana Stem",
  "Plantain Stem",
  "Green Garlic",
  "Water Chestnut",
  "Lotus Stem",
  "Fresh Turmeric",
  "Fresh Coconut",
];

const FRUITS_NAMES: string[] = [
  "Apple",
  "Banana",
  "Mango",
  "Orange",
  "Sweet Lime (Mosambi)",
  "Lemon",
  "Lime",
  "Papaya",
  "Guava",
  "Pomegranate",
  "Grapes",
  "Watermelon",
  "Muskmelon",
  "Pineapple",
  "Pear",
  "Peach",
  "Plum",
  "Apricot",
  "Cherry",
  "Strawberry",
  "Blueberry",
  "Raspberry",
  "Blackberry",
  "Mulberry",
  "Kiwi",
  "Avocado",
  "Dragon Fruit",
  "Passion Fruit",
  "Fig",
  "Dates",
  "Custard Apple",
  "Chikoo (Sapodilla)",
  "Jackfruit",
  "Jamun",
  "Litchi",
  "Longan",
  "Amla (Indian Gooseberry)",
  "Coconut",
  "Tender Coconut",
  "Wood Apple",
  "Bael",
  "Star Fruit (Carambola)",
  "Persimmon",
  "Korean Melon",
  "Sweet Tamarind",
  "Indian Jujube (Ber)",
  "Kinnow",
  "Mandarin",
  "Grapefruit",
  "Pomelo",
  "Cape Gooseberry",
  "Cranberry",
  "Gooseberry",
  "Rambutan",
  "Mangosteen",
  "Durian",
  "Soursop",
  "Breadfruit",
  "Prickly Pear",
  "Kumquat",
];

const EXOTICS_NAMES: string[] = [
  "Zucchini (Green)",
  "Yellow Zucchini",
  "Asparagus",
  "Brussels Sprouts",
  "Artichoke",
  "Kale",
  "Pak Choi (Bok Choy)",
  "Chinese Cabbage (Napa Cabbage)",
  "Red Cabbage",
  "Fennel Bulb",
  "Swiss Chard",
  "Arugula (Rocket Leaves)",
  "Endive",
  "Radicchio",
  "Watercress",
  "Purple Cauliflower",
  "Romanesco",
  "Purple Carrot",
  "Heirloom Tomato",
  "Baby Corn",
  "Sugar Snap Peas",
  "Snow Peas",
  "Edamame",
  "Shiitake Mushroom",
  "Portobello Mushroom",
  "Oyster Mushroom",
  "Enoki Mushroom",
  "King Oyster Mushroom",
  "Truffle Mushroom",
  "Red/Yellow Cherry Tomato",
  "Red Cabbage Microgreens",
  "Broccoli Microgreens",
  "Kohlrabi Microgreens",
  "Fresh Rosemary",
  "Fresh Thyme",
  "Fresh Oregano",
  "Lemongrass",
  "Galangal",
  "Daikon Radish",
  "Bamboo Shoot",
  "Tatsoi",
  "Mizuna",
  "Yellow Dragon Fruit",
  "Red Dragon Fruit",
  "Mangosteen",
  "Rambutan",
  "Lychee",
  "Passion Fruit",
  "Durian",
  "Blueberry",
  "Raspberry",
  "Blackberry",
  "Goji Berry",
  "Golden Kiwi",
  "Red Banana",
  "Plantain",
  "Pomelo",
  "Feijoa",
  "Salak (Snake Fruit)",
  "Jackfruit Bulb",
  "Fresh Cranberry",
];

const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function pickProductImage(name: string, categorySlug: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("tomato")) return "/images/products/tomato.jpg";
  if (lower.includes("onion") || lower.includes("shallot") || lower.includes("leek")) {
    return "/images/products/onion.jpg";
  }
  if (lower.includes("potato") || lower.includes("yam") || lower.includes("taro")) {
    return "/images/products/potato.jpg";
  }
  if (
    lower.includes("coriander") ||
    lower.includes("spinach") ||
    lower.includes("amaranth") ||
    lower.includes("fenugreek") ||
    lower.includes("mint") ||
    lower.includes("curry") ||
    lower.includes("gongura") ||
    lower.includes("moringa") ||
    lower.includes("mustard") ||
    lower.includes("bathua") ||
    lower.includes("lettuce") ||
    lower.includes("basil") ||
    lower.includes("parsley") ||
    lower.includes("dill") ||
    lower.includes("leaves")
  ) {
    return "/images/products/coriander.jpg";
  }
  if (lower.includes("gourd") || lower.includes("pumpkin") || lower.includes("cucumber") || lower.includes("chayote")) {
    return "/images/categories/gourds.jpg";
  }
  if (lower.includes("carrot") || lower.includes("beetroot") || lower.includes("radish") || lower.includes("turnip")) {
    return "/images/categories/root.jpg";
  }
  if (
    lower.includes("ginger") ||
    lower.includes("garlic") ||
    lower.includes("chilli") ||
    lower.includes("turmeric") ||
    lower.includes("lemongrass") ||
    lower.includes("galangal") ||
    lower.includes("rosemary") ||
    lower.includes("thyme") ||
    lower.includes("oregano")
  ) {
    return "/images/categories/herbs.jpg";
  }
  if (categorySlug === "fruits") return "/images/categories/fruits.jpg";
  if (categorySlug === "exotics") return "/images/categories/exotic.jpg";
  return "/images/categories/leafy.jpg";
}

function pickUnit(name: string): string {
  const lower = name.toLowerCase();
  if (
    lower.includes("leaves") ||
    lower.includes("spinach") ||
    lower.includes("amaranth") ||
    lower.includes("coriander") ||
    lower.includes("mint") ||
    lower.includes("dill") ||
    lower.includes("parsley") ||
    lower.includes("basil") ||
    lower.includes("rosemary") ||
    lower.includes("thyme") ||
    lower.includes("oregano") ||
    lower.includes("spring onion")
  ) {
    return "1 bunch";
  }
  if (
    lower.includes("coconut") ||
    lower.includes("watermelon") ||
    lower.includes("pineapple") ||
    lower.includes("cauliflower") ||
    lower.includes("cabbage") ||
    lower.includes("banana flower")
  ) {
    return "1 piece";
  }
  return "1 kg";
}

function buildCategoryProducts(
  category: PdfCatalogCategory,
  names: string[]
): PdfCatalogProduct[] {
  return names.map((name, index) => {
    const base =
      category.slug === "vegetables"
        ? 30 + ((index * 7) % 65)
        : category.slug === "fruits"
          ? 55 + ((index * 11) % 140)
          : 90 + ((index * 13) % 210);
    const b2cPrice = Math.round(base);
    const b2bPrice = Math.max(15, Math.round(base * 0.82));
    const slug = `${category.slug}-${toSlug(name)}`;

    return {
      id: `prod-${slug}`,
      name,
      slug,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      description: `Hand-sorted, triple-washed ${name} from THE VEGGIES Hyderabad hub. Freshly packed for next-day morning delivery.`,
      unit: pickUnit(name),
      b2cPrice,
      b2bPrice,
      stock: 100,
      isAvailable: true,
      isFeatured: index < 4,
      isBestSeller: index >= 2 && index < 7,
      isFreshArrival: index >= 4 && index < 9,
      isTodaySpecial: index >= 1 && index < 5,
      primaryImage: pickProductImage(name, category.slug),
    };
  });
}

export const PDF_PRODUCTS: PdfCatalogProduct[] = [
  ...buildCategoryProducts(PDF_CATEGORIES[0], VEGETABLES_NAMES),
  ...buildCategoryProducts(PDF_CATEGORIES[1], FRUITS_NAMES),
  ...buildCategoryProducts(PDF_CATEGORIES[2], EXOTICS_NAMES),
];
