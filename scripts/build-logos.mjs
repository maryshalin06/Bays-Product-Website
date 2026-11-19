// Builds vector logo assets from the Baloo 2 ExtraBold outlines + a hand-drawn leaf apostrophe.
// Provisional: replace with the approved vector master when the brand studio supplies it.
import fs from "node:fs";
import opentype from "opentype.js";

const GREEN = "#0F3D2E", YELLOW = "#FFBB2D", CREAM = "#F8F4E9";
const buf = fs.readFileSync("node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff");
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const SIZE = 200;

const glyphPath = (txt, x, y, size = SIZE) => font.getPath(txt, x, y, size, { kerning: true });
const bay = glyphPath("Bay", 0, 0);
const bb = bay.getBoundingBox();
const advBay = font.getAdvanceWidth("Bay", SIZE, { kerning: true });
// leaf apostrophe slot, then the "s"
const leafW = 46;
const sX = advBay + leafW - 6;
const sP = glyphPath("s", sX, 0);
const sb = sP.getBoundingBox();

const capTop = bb.y1;           // top of "B" (negative)
const leafH = 74;
// Leaf: teardrop leaning right, sitting above the x-height between "y" and "s".
const lx = advBay + 4, ly = capTop + 4;
const leaf = `M ${lx + 22} ${ly} C ${lx + 46} ${ly + 8}, ${lx + 48} ${ly + 40}, ${lx + 30} ${ly + leafH} C ${lx + 22} ${ly + leafH + 4}, ${lx + 12} ${ly + leafH - 6}, ${lx + 14} ${ly + leafH - 14} C ${lx + 4} ${ly + 40}, ${lx + 4} ${ly + 14}, ${lx + 22} ${ly} Z`;

const d = (p) => p.toPathData(2);
const wordD = d(bay) + " " + d(sP);
const minX = bb.x1, maxX = sb.x2 + 6, minY = capTop - 6, maxY = bb.y2 + 8;
const W = maxX - minX, H = maxY - minY;
const vb = `${minX.toFixed(1)} ${minY.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`;

const word = (fg, leafc) => `<path d="${wordD}" fill="${fg}"/><path d="${leaf}" fill="${leafc}"/>`;
const svg = (viewBox, inner, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${extra} role="img" aria-label="Bay’s">${inner}</svg>\n`;

// Monogram "B" (outlined from the same font) with leaf
const mono = glyphPath("B", 0, 0, 300);
const mb = mono.getBoundingBox();
const monoD = d(mono);
const mW = mb.x2 - mb.x1, mH = mb.y2 - mb.y1;
const pad = 70;
const monoView = `${(mb.x1 - pad).toFixed(1)} ${(mb.y1 - pad - 20).toFixed(1)} ${(mW + pad * 2 + 50).toFixed(1)} ${(mH + pad * 2 + 20).toFixed(1)}`;
const mleaf = (c) => {
  const x = mb.x2 - 6, y = mb.y1 - 24;
  return `<path d="M ${x + 20} ${y} C ${x + 52} ${y + 10}, ${x + 54} ${y + 50}, ${x + 32} ${y + 84} C ${x + 22} ${y + 90}, ${x + 8} ${y + 78}, ${x + 12} ${y + 66} C ${x - 2} ${y + 46}, ${x - 2} ${y + 18}, ${x + 20} ${y} Z" fill="${c}"/>`;
};
const tile = (bg, fg, leafc) => {
  const vbw = mW + pad * 2 + 50, vbh = mH + pad * 2 + 20;
  const vx = mb.x1 - pad, vy = mb.y1 - pad - 20;
  return svg(`${vx.toFixed(1)} ${vy.toFixed(1)} ${vbw.toFixed(1)} ${vbh.toFixed(1)}`,
    `<rect x="${vx.toFixed(1)}" y="${vy.toFixed(1)}" width="${vbw.toFixed(1)}" height="${vbh.toFixed(1)}" rx="${(vbw * 0.24).toFixed(1)}" fill="${bg}"/><path d="${monoD}" fill="${fg}"/>${mleaf(leafc)}`);
};

fs.mkdirSync("public/brand", { recursive: true });
fs.writeFileSync("public/brand/bays-wordmark.svg", svg(vb, word(GREEN, YELLOW)));
fs.writeFileSync("public/brand/bays-wordmark-reverse.svg", svg(vb, word(CREAM, YELLOW)));
fs.writeFileSync("public/brand/bays-monogram.svg", svg(monoView, `<path d="${monoD}" fill="${GREEN}"/>${mleaf(YELLOW)}`));
fs.writeFileSync("public/brand/bays-app-icon.svg", tile(GREEN, CREAM, YELLOW));
fs.mkdirSync("src/app", { recursive: true });
fs.writeFileSync("src/app/icon.svg", tile(GREEN, CREAM, YELLOW));

// Horizontal lockup: wordmark + divider + tagline (tagline set in Figtree-like sans via system outlines would add weight; use <text> with web-safe fallback for static file)
const hz = (fg, leafc, tagc) => {
  const sc = 0.5; const w = W * sc, h = H * sc;
  return svg(`0 0 ${(w + 300).toFixed(0)} ${h.toFixed(0)}`,
    `<g transform="translate(${(-minX * sc).toFixed(1)} ${(-minY * sc).toFixed(1)}) scale(${sc})">${word(fg, leafc)}</g><rect x="${(w + 22).toFixed(0)}" y="${(h * 0.25).toFixed(0)}" width="2" height="${(h * 0.5).toFixed(0)}" fill="${tagc}" opacity=".5"/><g font-family="Figtree, Arial, sans-serif" font-weight="700" font-size="${(h * 0.14).toFixed(0)}" letter-spacing="3" fill="${tagc}"><text x="${(w + 38).toFixed(0)}" y="${(h * 0.47).toFixed(0)}">GOODNESS</text><text x="${(w + 38).toFixed(0)}" y="${(h * 0.66).toFixed(0)}">FOR EVERYDAY LIFE</text></g>`);
};
fs.writeFileSync("public/brand/bays-horizontal.svg", hz(GREEN, YELLOW, GREEN));
fs.writeFileSync("public/brand/bays-horizontal-reverse.svg", hz(CREAM, YELLOW, CREAM));

// OG / social share image 1200x630
const ogScale = 0.95 * 1200 / 4 / W * 1.0;
const ogw = W * ogScale, ogh = H * ogScale;
fs.writeFileSync("public/brand/bays-og.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${GREEN}"/><circle cx="1130" cy="540" r="210" fill="${YELLOW}"/><path d="M 780 630 A 230 230 0 0 1 1010 400 L 1010 630 Z" fill="#CC2828"/><circle cx="90" cy="60" r="120" fill="#2563EB" opacity=".9"/><g transform="translate(${(120 - minX * ogScale).toFixed(1)} ${(190 - minY * ogScale).toFixed(1)}) scale(${ogScale.toFixed(3)})">${word(CREAM, YELLOW)}</g><text x="124" y="${(190 + ogh + 70).toFixed(0)}" font-family="Figtree, Arial, sans-serif" font-weight="700" font-size="30" letter-spacing="6" fill="${CREAM}">GOODNESS FOR EVERYDAY LIFE</text></svg>\n`);

// Reusable TS module for the React Logo component
fs.writeFileSync("src/components/brand/logo-paths.ts",
`// Generated by scripts/build-logos.mjs — do not edit by hand.
export const WORD_VIEWBOX = ${JSON.stringify(vb)};
export const WORD_PATH = ${JSON.stringify(wordD)};
export const LEAF_PATH = ${JSON.stringify(leaf)};
export const MONO_VIEWBOX = ${JSON.stringify(monoView)};
export const MONO_PATH = ${JSON.stringify(monoD)};
export const MONO_LEAF_PATH = ${JSON.stringify(mleaf("x").match(/d="([^"]+)"/)[1])};
export const WORD_ASPECT = ${(W / H).toFixed(4)};
`);
console.log("ok", W.toFixed(0), H.toFixed(0));
