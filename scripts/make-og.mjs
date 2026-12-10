// Génère l'image de partage par défaut (1200 × 630) à partir de l'icône. Relancer si l'icône change : node scripts/make-og.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";

const icon = await sharp(readFileSync("public/icons/icon.svg"), { density: 384 }).resize(300, 300).png().toBuffer();
const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#FBE9D8"/>
  <rect x="0" y="600" width="1200" height="30" fill="#F38B4D"/>
  <g font-family="Fredoka, 'Nunito Sans', 'DejaVu Sans', Arial, sans-serif" fill="#213E6D">
    <text x="420" y="285" font-size="100" font-weight="700">Okay Turtle</text>
    <text x="420" y="360" font-size="40" font-weight="600">Dive pro theory exam practice</text>
    <text x="420" y="418" font-size="34">Divemaster · Instructor</text>
  </g>
</svg>`);
await sharp(text).composite([{ input: icon, left: 70, top: 150 }]).png().toFile("public/icons/og.png");
console.log("Image de partage générée.");
