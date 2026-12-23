// The Cat Clearly Did Not Knock Over That Mug
// Deterministic 1024x1024 PNG, painted pixel-by-pixel. No assets, no randomness.
// A grey tabby with a halo and both paws up, beside a tipped red mug.
// The paw prints in the coffee are, legally speaking, circumstantial.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;
type Col = [number, number, number];
const buf = new Uint8Array(W * H * 3);

function px(x: number, y: number, c: Col, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
  buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
  buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
}
function rect(x0: number, y0: number, x1: number, y1: number, c: Col, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) px(x, y, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) px(x, y, c, a);
    }
}
function disc(cx: number, cy: number, r: number, c: Col, a = 1): void { ellipse(cx, cy, r, r, c, a); }
function ring(cx: number, cy: number, rx: number, ry: number, w: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= w / 2) px(x, y, c, a);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, w: number, c: Col, a = 1): void {
  const minX = Math.floor(Math.min(x0, x1) - w), maxX = Math.ceil(Math.max(x0, x1) + w);
  const minY = Math.floor(Math.min(y0, y1) - w), maxY = Math.ceil(Math.max(y0, y1) + w);
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    let t = ((x - x0) * dx + (y - y0) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const ex = x0 + t * dx - x, ey = y0 + t * dy - y;
    if (ex * ex + ey * ey <= (w / 2) * (w / 2)) px(x, y, c, a);
  }
}
function poly(pts: [number, number][], c: Col, a = 1): void {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) px(x, y, c, a);
    }
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: Col, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) {
    const qx = Math.max(x0 + r - x, x - (x1 - r), 0);
    const qy = Math.max(y0 + r - y, y - (y1 - r), 0);
    if (qx * qx + qy * qy <= r * r) px(x, y, c, a);
  }
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mix = (a: Col, b: Col, t: number): Col =>
  [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];

// Palette: grey tabby + cream against a mint kitchen wall, red mug as the victim.
const INK: Col = [52, 48, 56];
const GREY: Col = [148, 156, 168];
const GREY_D: Col = [104, 112, 128];
const GREY_L: Col = [196, 202, 212];
const CREAM: Col = [250, 244, 232];
const PINK: Col = [244, 150, 160];
const RED: Col = [214, 60, 56];
const RED_D: Col = [164, 38, 38];
const RED_L: Col = [244, 116, 104];
const COFFEE: Col = [102, 58, 30];
const COFFEE_D: Col = [70, 38, 20];
const COFFEE_L: Col = [160, 104, 56];
const GOLD: Col = [252, 206, 84];
const WHITE: Col = [255, 255, 255];

// ---- Mint kitchen wall ----
for (let y = 0; y < 700; y++) rect(0, y, W, y + 1, mix([216, 240, 228], [168, 216, 196], y / 700));
for (let x = 128; x < W; x += 128) rect(x, 0, x + 4, 700, [150, 200, 180], 0.45);
poly([[0, 0], [430, 0], [180, 700], [0, 700]], [255, 255, 240], 0.22);

// Framed fish picture, upper right (no lettering anywhere).
rrect(742, 56, 966, 262, 14, [120, 84, 52]);
rrect(758, 72, 950, 246, 10, [240, 248, 244]);
ellipse(838, 160, 66, 36, [96, 168, 196]);
poly([[896, 160], [934, 122], [934, 198]], [96, 168, 196]);
disc(812, 150, 8, WHITE);
disc(812, 150, 4, INK);
for (const [x, y] of [[786, 104], [820, 92], [884, 100]] as const) ring(x, y, 10, 10, 4, [140, 200, 216], 0.9);

// Wall clock upper left, hands at the exact moment of the incident.
disc(128, 140, 74, [120, 84, 52]);
disc(128, 140, 64, CREAM);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  disc(128 + Math.cos(a) * 50, 140 + Math.sin(a) * 50, 4, INK, 0.75);
}
line(128, 140, 128, 96, 8, INK);
line(128, 140, 162, 158, 8, INK);
disc(128, 140, 8, RED);

// Potted plant on a small shelf, far right — another survivor.
rect(846, 470, 1004, 488, [140, 96, 58]);
poly([[892, 470], [958, 470], [946, 408], [904, 408]], [196, 106, 66]);
rect(898, 396, 952, 414, [170, 84, 50]);
for (const [x, y, r] of [[892, 372, 34], [928, 340, 40], [962, 374, 32], [925, 384, 36]] as const)
  disc(x, y, r, [74, 156, 96]);
for (const [x, y, r] of [[906, 356, 20], [944, 330, 18]] as const)
  disc(x, y, r, [110, 190, 122], 0.8);

// ---- Wooden table ----
for (let y = 700; y < H; y++)
  rect(0, y, W, y + 1, mix([212, 160, 104], [156, 104, 60], (y - 700) / (H - 700)));
rect(0, 690, W, 708, [128, 82, 44]);
rect(0, 708, W, 714, [240, 196, 140], 0.85);
for (const y of [800, 892, 962]) rect(0, y, W, y + 5, [132, 84, 46], 0.6);
for (let i = 0; i < 22; i++) {
  const y = 730 + i * 13, x = (i * 173) % 880;
  line(x, y, x + 90 + (i % 4) * 26, y + 3, 3, [176, 120, 70], 0.4);
}

// Contact shadows.
ellipse(372, 956, 262, 46, [70, 44, 22], 0.32);
ellipse(796, 912, 228, 40, [70, 44, 22], 0.34);

// ---- The coffee puddle: big, glossy, undeniable ----
ellipse(726, 888, 246, 58, COFFEE_D);
ellipse(726, 884, 232, 52, COFFEE);
ellipse(668, 872, 150, 32, COFFEE_L, 0.5);
ellipse(806, 896, 96, 24, COFFEE_D, 0.55);
ellipse(540, 908, 62, 18, COFFEE);       // creeping tendril toward the cat
ellipse(478, 922, 34, 12, COFFEE, 0.9);
for (const [x, y, r] of [[612, 830, 13], [668, 812, 9], [884, 838, 11], [940, 874, 8], [580, 866, 7]] as const)
  disc(x, y, r, COFFEE);                  // splash droplets
ellipse(726, 880, 120, 22, WHITE, 0.16);  // glossy sheen

// Wet paw prints walking away from the puddle toward the suspect.
function pawPrint(x: number, y: number, s: number, a: number): void {
  ellipse(x, y, 17 * s, 13 * s, COFFEE_D, a);
  for (const dx of [-18, -6, 6, 18]) disc(x + dx * s, y - 17 * s, 6.5 * s, COFFEE_D, a);
}
pawPrint(640, 936, 1, 0.9);
pawPrint(566, 968, 0.95, 0.75);
pawPrint(700, 972, 0.9, 0.6);

// ---- Tail curled around the base, striped, tip flicking ----
for (let t = 0; t <= 1; t += 0.01) {
  const x = 150 + t * 420, y = 940 - Math.sin(t * Math.PI) * 26;
  disc(x, y, 34, INK);
}
for (let t = 0; t <= 1; t += 0.01) {
  const x = 150 + t * 420, y = 940 - Math.sin(t * Math.PI) * 26;
  disc(x, y, 27, GREY);
}
for (let i = 0; i < 6; i++) {
  const t = 0.12 + i * 0.15;
  const x = 150 + t * 420, y = 940 - Math.sin(t * Math.PI) * 26;
  line(x, y - 24, x + 8, y + 24, 11, GREY_D, 0.85);
}
disc(574, 922, 28, CREAM); // cream tail tip

// ---- Body: sitting upright, cream belly, tabby stripes ----
const CX = 372;
ellipse(CX, 738, 216, 238, INK);
ellipse(CX, 738, 206, 228, GREY);
ellipse(CX - 118, 706, 74, 168, GREY_L, 0.55);
ellipse(CX + 128, 724, 66, 164, GREY_D, 0.4);
ellipse(CX, 780, 118, 158, CREAM); // belly
for (const [x, y] of [[CX - 168, 640], [CX - 182, 716], [CX + 168, 640], [CX + 182, 716]] as const)
  line(x, y, x + (x < CX ? 44 : -44), y + 16, 13, GREY_D, 0.8);
// Haunches and front feet planted on the table.
ellipse(CX - 168, 896, 86, 62, INK);
ellipse(CX + 168, 896, 86, 62, INK);
ellipse(CX - 168, 892, 76, 53, GREY);
ellipse(CX + 168, 892, 76, 53, GREY);
ellipse(CX - 84, 946, 62, 30, INK);
ellipse(CX + 84, 946, 62, 30, INK);
ellipse(CX - 84, 942, 54, 24, CREAM);
ellipse(CX + 84, 942, 54, 24, CREAM);
for (const s of [-1, 1]) for (const dx of [-18, 0, 18])
  line(CX + s * 84 + dx, 928, CX + s * 84 + dx, 950, 5, INK, 0.55);
// One front foot has coffee on it. Coincidence, surely.
ellipse(CX + 96, 950, 30, 13, COFFEE, 0.75);

// ---- Both front paws UP in surrender ----
for (const s of [-1, 1]) {
  line(CX + s * 150, 668, CX + s * 252, 492, 78, INK);
  line(CX + s * 150, 668, CX + s * 252, 492, 64, GREY);
  line(CX + s * 196, 580, CX + s * 232, 516, 12, GREY_D, 0.8); // arm stripe
  ellipse(CX + s * 262, 462, 52, 60, INK);
  ellipse(CX + s * 262, 458, 44, 52, CREAM);
  // Pink toe beans facing the jury.
  ellipse(CX + s * 262, 478, 20, 16, PINK);
  for (const dx of [-26, -9, 9, 26]) disc(CX + s * 262 + dx, 436 - Math.abs(dx) * 0.35, 9, PINK);
}

// ---- Ears: tall, pink inners, one slightly folded in shame ----
poly([[CX - 158, 330], [CX - 196, 138], [CX - 52, 228]], INK);
poly([[CX - 146, 318], [CX - 182, 160], [CX - 66, 234]], GREY);
poly([[CX - 132, 292], [CX - 154, 196], [CX - 88, 242]], PINK);
poly([[CX + 158, 330], [CX + 206, 196], [CX + 52, 228]], INK); // folded tip
poly([[CX + 146, 318], [CX + 192, 212], [CX + 66, 234]], GREY);
poly([[CX + 132, 292], [CX + 162, 232], [CX + 88, 242]], PINK);

// ---- Head: big grey tabby, cream muzzle ----
ellipse(CX, 398, 192, 172, INK);
ellipse(CX, 398, 183, 163, GREY);
ellipse(CX - 76, 336, 84, 80, GREY_L, 0.5);
ellipse(CX + 122, 412, 58, 104, GREY_D, 0.35);
// Forehead tabby "M" stripes.
for (const dx of [-58, -20, 20, 58])
  line(CX + dx, 252, CX + dx * 0.82, 308, 12, GREY_D, 0.85);
for (const s of [-1, 1]) {
  line(CX + s * 150, 380, CX + s * 104, 392, 11, GREY_D, 0.8); // cheek stripes
  line(CX + s * 146, 424, CX + s * 106, 428, 11, GREY_D, 0.8);
}
ellipse(CX - 104, 472, 76, 66, CREAM);
ellipse(CX + 104, 472, 76, 66, CREAM);
ellipse(CX, 492, 104, 68, CREAM);

// Halo of innocence, floating, slightly tilted.
ring(CX + 6, 196, 96, 24, 15, [196, 148, 40], 0.9);
ring(CX + 6, 192, 96, 24, 11, GOLD);
ring(CX + 6, 188, 96, 24, 5, [255, 236, 160], 0.95);
for (const [x, y, r] of [[CX - 128, 168, 13], [CX + 140, 156, 11], [CX + 96, 226, 9]] as const) {
  poly([[x, y - r], [x + r * 0.28, y - r * 0.28], [x + r, y], [x + r * 0.28, y + r * 0.28],
    [x, y + r], [x - r * 0.28, y + r * 0.28], [x - r, y], [x - r * 0.28, y - r * 0.28]], GOLD, 0.95);
}

// Huge innocent eyes gazing up and AWAY from the mug (to the left).
for (const s of [-1, 1]) {
  const ex = CX + s * 80, ey = 398;
  ellipse(ex, ey, 42, 50, INK);
  ellipse(ex, ey, 36, 44, WHITE);
  ellipse(ex - 13, ey - 14, 24, 30, [72, 150, 96]); // green iris, up-left
  ellipse(ex - 14, ey - 15, 12, 19, [22, 30, 24]);
  disc(ex - 22, ey - 28, 9, WHITE);
  disc(ex - 4, ey - 2, 4.5, WHITE, 0.95);
  // Raised innocent brows.
  line(ex - 36, ey - 62, ex + 34, ey - 70, 9, GREY_D, 0.9);
}
// Blush: caught, but adorable.
ellipse(CX - 128, 462, 38, 22, PINK, 0.5);
ellipse(CX + 128, 462, 38, 22, PINK, 0.5);

// Pink nose, tiny "who, me?" mouth.
poly([[CX - 20, 478], [CX + 20, 478], [CX, 500]], [232, 110, 128]);
line(CX, 500, CX, 512, 6, INK);
ring(CX - 16, 518, 16, 11, 6, INK);   // w-shaped cat mouth
ring(CX + 16, 518, 16, 11, 6, INK);
ellipse(CX, 520, 34, 16, CREAM, 0.0);
// Whiskers, all pointing innocently outward.
for (const s of [-1, 1]) for (const [dy, tilt] of [[-14, -26], [2, -4], [18, 20]] as const)
  line(CX + s * 62, 492 + dy, CX + s * 196, 492 + dy + tilt, 5, WHITE, 0.9);

// ---- The victim: red mug on its side, mouth toward the spill ----
ring(922, 796, 46, 58, 30, INK);          // handle, upper right
ring(922, 796, 46, 58, 18, RED_D);
poly([[700, 712], [884, 742], [884, 856], [700, 886]], INK);   // body silhouette
poly([[712, 724], [872, 752], [872, 844], [712, 874]], RED);
poly([[712, 724], [872, 752], [872, 782], [712, 756]], RED_L, 0.8); // top sheen
poly([[712, 842], [872, 818], [872, 844], [712, 874]], RED_D, 0.75); // base shade
// White paw badge on the mug body — the brand of the accused.
ellipse(796, 806, 24, 18, CREAM, 0.95);
for (const dx of [-28, 0, 28]) disc(796 + dx, 778, 10, CREAM, 0.95);
// Open mouth of the mug: dark ellipse rim facing the puddle.
ellipse(706, 799, 34, 88, INK);
ellipse(704, 799, 27, 79, CREAM);
ellipse(702, 799, 20, 68, COFFEE_D);
ellipse(700, 772, 11, 34, COFFEE_L, 0.7);
// Last dribble escaping the rim into the puddle.
line(688, 856, 664, 884, 13, COFFEE);
disc(660, 888, 11, COFFEE);

// Nervous sweat drops flying off the suspect — totally calm, obviously.
for (const [x, y, s] of [[CX - 216, 300, 1], [CX + 222, 286, 1.15], [CX + 196, 356, 0.8]] as const) {
  poly([[x, y - 26 * s], [x + 15 * s, y + 8 * s], [x - 15 * s, y + 8 * s]], [140, 206, 232]);
  disc(x, y + 8 * s, 14 * s, [140, 206, 232]);
  disc(x - 5 * s, y + 3 * s, 4.5 * s, WHITE, 0.9);
}
// Wobble arcs beside the surrender paws: the paws are trembling.
for (const s of [-1, 1]) for (const r of [66, 84])
  ring(CX + s * 262, 458, r, r, 6, GREY_D, 0.35);

// ---- PNG encoder (CRC32 table + zlib deflate, filter 0, 8-bit RGB) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 3));
for (let y = 0; y < H; y++) raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
const ihdr = new Uint8Array(13);
const idv = new DataView(ihdr.buffer);
idv.setUint32(0, W); idv.setUint32(4, H);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour RGB, no interlace
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', new Uint8Array(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'entry.png');
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
