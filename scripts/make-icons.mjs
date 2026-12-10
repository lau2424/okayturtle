// Génère les icônes PNG de l'application à partir du SVG. Relancer si l'icône change : node scripts/make-icons.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("public/icons/icon.svg");
const navy = { r: 33, g: 62, b: 109, alpha: 1 };
const render = (size) => sharp(svg, { density: 384 }).resize(size, size);
await render(192).png().toFile("public/icons/icon-192.png");
await render(512).png().toFile("public/icons/icon-512.png");
// iOS arrondit lui-même les coins : fond plein, sans transparence.
await render(180).flatten({ background: navy }).png().toFile("src/app/apple-icon.png");
// Icône « maskable » : le dessin tient dans la zone de sécurité centrale (80 %).
const inner = await sharp(svg, { density: 384 }).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: navy } })
  .composite([{ input: inner, gravity: "center" }])
  .png()
  .toFile("public/icons/icon-maskable-512.png");
// favicon.ico : demandé d'office par les navigateurs et certains robots. Conteneur ICO autour de deux PNG.
const sizes = [32, 48];
const pngs = await Promise.all(sizes.map((s) => render(s).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const at = 6 + 16 * i;
  header.writeUInt8(s, at);
  header.writeUInt8(s, at + 1);
  header.writeUInt16LE(1, at + 4);
  header.writeUInt16LE(32, at + 6);
  header.writeUInt32LE(pngs[i].length, at + 8);
  header.writeUInt32LE(offset, at + 12);
  offset += pngs[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([header, ...pngs]));
console.log("Icônes générées.");
