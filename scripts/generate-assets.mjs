import fs from "fs";
import path from "path";

const pub = path.join(process.cwd(), "public", "images");
fs.mkdirSync(path.join(pub, "categories"), { recursive: true });
fs.mkdirSync(path.join(pub, "products"), { recursive: true });

function makeBadgeSvg(bg, accent, emoji, label, sub = "") {
  const safeText = `${label}${sub ? " · " + sub : ""}`
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <defs>
    <radialGradient id="g" cx="50%" cy="42%" r="58%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="${bg}"/>
    </radialGradient>
  </defs>
  <rect width="320" height="320" rx="36" fill="url(#g)"/>
  <circle cx="160" cy="145" r="98" fill="${accent}" opacity="0.14"/>
  <circle cx="160" cy="145" r="76" fill="${accent}" opacity="0.16"/>
  <text x="160" y="172" font-size="112" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  <rect x="44" y="254" width="232" height="38" rx="19" fill="#FFFFFF" opacity="0.9"/>
  <text x="160" y="278" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#28630E" text-anchor="middle">${safeText}</text>
</svg>`;
}

const categories = [
  ["leafy", "#EFF8E5", "#478D19", "🥬", "Leafy Greens"],
  ["root", "#FFF3E6", "#E78A2D", "🥕", "Root Veggies"],
  ["gourds", "#ECFDF3", "#2E7D32", "🥒", "Fresh Gourds"],
  ["exotic", "#F5EFF8", "#793D82", "🥦", "Exotic Veggies"],
  ["fruits", "#FFF8E1", "#F59E0B", "🍌", "Fresh Fruits"],
  ["herbs", "#F1F8E9", "#558B2F", "🌿", "Herbs & Spices"],
];

for (const [slug, bg, accent, emoji, label] of categories) {
  fs.writeFileSync(
    path.join(pub, "categories", `${slug}.svg`),
    makeBadgeSvg(bg, accent, emoji, label)
  );
}

const products = [
  ["tomato", "#FEE2E2", "#DC2626", "🍅", "Fresh Tomato", "Farm Fresh"],
  ["onion", "#F3E8FF", "#793D82", "🧅", "Red Onion", "Grade A"],
  ["potato", "#FEF3C7", "#D97706", "🥔", "Fresh Potato", "Washed"],
  ["spinach", "#DCFCE7", "#16A34A", "🥬", "Spinach (Palak)", "Organic"],
  ["coriander", "#ECFDF5", "#15803D", "🌿", "Coriander", "Aromatic"],
  ["fenugreek", "#E8F5E9", "#2E7D32", "🌱", "Fenugreek (Methi)", "Tender"],
  ["amaranth", "#FCE7F3", "#BE185D", "🌺", "Red Amaranth", "Fresh Cut"],
  ["carrot", "#FFEDD5", "#EA580C", "🥕", "Ooty Carrot", "Sweet"],
  ["beetroot", "#FCE7F3", "#9D174D", "🍠", "Beetroot", "Farm Pick"],
  ["radish", "#F3F4F6", "#4B5563", "🤍", "White Radish", "Crisp"],
  ["bottle-gourd", "#ECFCCB", "#65A30D", "🥒", "Bottle Gourd", "Tender"],
  ["ridge-gourd", "#DCFCE7", "#15803D", "🥬", "Ridge Gourd", "Fresh"],
  ["bitter-gourd", "#E0F2FE", "#047857", "🥒", "Bitter Gourd", "Healthy"],
  ["broccoli", "#DCFCE7", "#166534", "🥦", "Broccoli", "Exotic"],
  ["bell-pepper", "#FEF9C3", "#CA8A04", "🫑", "Yellow Pepper", "Crisp"],
  ["red-capsicum", "#FEE2E2", "#B91C1C", "🫑", "Red Capsicum", "Sweet"],
  ["mushroom", "#F5F5F4", "#78716C", "🍄", "Button Mushroom", "200g Pack"],
  ["banana", "#FEF9C3", "#EAB308", "🍌", "Robusta Banana", "Ripe"],
  ["apple", "#FEE2E2", "#DC2626", "🍎", "Shimla Apple", "Crisp"],
  ["pomegranate", "#FFE4E6", "#E11D48", "🫐", "Pomegranate", "Juicy"],
  ["ginger", "#FEF3C7", "#B45309", "🫚", "Fresh Ginger", "Spicy"],
  ["garlic", "#F9FAFB", "#6B7280", "🧄", "Desi Garlic", "Pungent"],
  ["green-chilli", "#DCFCE7", "#15803D", "🌶️", "Green Chilli", "Spicy"],
  ["mint", "#ECFDF5", "#059669", "🌿", "Fresh Mint", "Cooling"],
];

for (const [slug, bg, accent, emoji, label, sub] of products) {
  fs.writeFileSync(
    path.join(pub, "products", `${slug}.svg`),
    makeBadgeSvg(bg, accent, emoji, label, sub)
  );
}

const basketSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 280">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#EFF8E5"/>
      <stop offset="100%" stop-color="#478D19"/>
    </linearGradient>
  </defs>
  <path d="M0,190 Q300,120 600,190 L600,280 L0,280 Z" fill="url(#bg)"/>
  <ellipse cx="300" cy="215" rx="170" ry="38" fill="#28630E" opacity="0.22"/>
  <path d="M165,165 L435,165 L405,235 Q300,255 195,235 Z" fill="#C68B59" stroke="#8C5832" stroke-width="5"/>
  <path d="M180,185 L420,185 M190,208 L410,208" stroke="#8C5832" stroke-width="3" opacity="0.5"/>
  <text x="210" y="138" font-size="68" text-anchor="middle">🥦</text>
  <text x="275" y="128" font-size="72" text-anchor="middle">🍅</text>
  <text x="345" y="132" font-size="68" text-anchor="middle">🥕</text>
  <text x="400" y="144" font-size="64" text-anchor="middle">🫑</text>
  <text x="155" y="152" font-size="56" text-anchor="middle">🥬</text>
  <text x="245" y="160" font-size="56" text-anchor="middle">🍆</text>
  <text x="320" y="162" font-size="54" text-anchor="middle">🧅</text>
</svg>`;

fs.writeFileSync(path.join(pub, "veg-basket.svg"), basketSvg);

console.log("Generated SVG assets in public/images/");
