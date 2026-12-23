// Paws Up, Halo On, Mug Down
// A deterministic 1024x1024 PNG painted pixel by pixel in pure TypeScript.
// The cat has never seen that mug. The halo proves it. The paw prints do not.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;
type Col = [number, number, number];
const img = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: Col, a = 1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  img[i] = Math.round(img[i] * (1 - a) + c[0] * a);
  img[i + 1] = Math.round(img[i + 1] * (1 - a) + c[1] * a);
  img[i + 2] = Math.round(img[i + 2] * (1 - a) + c[2] * a);
}
function box(x0: number, y0: number, x1: number, y1: number, c: Col, a = 1): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) put(x, y, c, a);
}
function ell(cx: number, cy: number, rx: number, ry: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) put(x, y, c, a);
    }
}
function disc(cx: number, cy: number, r: number, c: Col, a = 1): void {
  ell(cx, cy, r, r, c, a);
}
function ring(cx: number, cy: number, rx: number, ry: number, w: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= w / 2) put(x, y, c, a);
    }
}
function arc(cx: number, cy: number, rx: number, ry: number, w: number,
             a0: number, a1: number, c: Col, a = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) > w / 2) continue;
      let t = Math.atan2((y - cy) / ry, (x - cx) / rx);
      if (t < 0) t += Math.PI * 2;
      if (t >= a0 && t <= a1) put(x, y, c, a);
    }
}
function stroke(x0: number, y0: number, x1: number, y1: number, w: number, c: Col, a = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= steps; s++)
    disc(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, w / 2, c, a);
}
function poly(pts: [number, number][], c: Col, a = 1): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const hits: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [xa, ya] = pts[i];
      const [xb, yb] = pts[(i + 1) % pts.length];
      if ((ya <= y && yb > y) || (yb <= y && ya > y))
        hits.push(xa + ((y - ya) / (yb - ya)) * (xb - xa));
    }
    hits.sort((p, q) => p - q);
    for (let i = 0; i + 1 < hits.length; i += 2)
      for (let x = Math.ceil(hits[i]); x <= hits[i + 1]; x++) put(x, y, c, a);
  }
}
function sparkle(x: number, y: number, r: number, c: Col): void {
  poly([[x, y - r], [x + r * 0.26, y - r * 0.26], [x + r, y], [x + r * 0.26, y + r * 0.26],
        [x, y + r], [x - r * 0.26, y + r * 0.26], [x - r, y], [x - r * 0.26, y - r * 0.26]], c, 0.95);
}
function pawPrint(x: number, y: number, s: number, c: Col, a: number): void {
  ell(x, y, 16 * s, 12 * s, c, a);
  for (const [dx, dy] of [[-20, -12], [-7, -18], [7, -18], [20, -12]] as const)
    ell(x + dx * s, y + dy * s, 6 * s, 8 * s, c, a);
}

// Palette
const WALL_TOP: Col = [186, 226, 205];
const WALL_LOW: Col = [246, 238, 214];
const WOOD: Col = [176, 118, 72];
const WOOD_D: Col = [140, 88, 50];
const GREY: Col = [148, 156, 168];
const GREY_D: Col = [104, 112, 128];
const CREAM: Col = [252, 244, 224];
const PINK: Col = [244, 150, 164];
const RED: Col = [206, 52, 52];
const RED_D: Col = [160, 34, 38];
const COFFEE: Col = [92, 52, 28];
const COFFEE_L: Col = [140, 88, 48];
const GOLD: Col = [250, 196, 64];
const GREEN: Col = [64, 170, 96];
const WHITE: Col = [255, 255, 255];
const INK: Col = [44, 40, 48];

// ---- Kitchen wall: mint fading to cream ----
for (let y = 0; y < 690; y++) {
  const t = y / 690;
  const c: Col = [
    Math.round(WALL_TOP[0] + (WALL_LOW[0] - WALL_TOP[0]) * t),
    Math.round(WALL_TOP[1] + (WALL_LOW[1] - WALL_TOP[1]) * t),
    Math.round(WALL_TOP[2] + (WALL_LOW[2] - WALL_TOP[2]) * t),
  ];
  box(0, y, W, y + 1, c);
}
// Faint wall tiles
for (let x = 0; x <= W; x += 128) box(x, 0, x + 3, 690, WHITE, 0.16);
for (let y = 0; y <= 690; y += 128) box(0, y, W, y + 3, WHITE, 0.16);

// ---- Framed fish picture, top left ----
box(78, 84, 308, 272, WOOD_D);
box(94, 100, 292, 256, [214, 240, 244]);
ell(178, 178, 62, 34, [246, 150, 80]);
poly([[232, 178], [278, 140], [278, 216]], [246, 150, 80]);
disc(146, 168, 7, INK);
arc(128, 190, 16, 12, 5, 0.2, 2.4, [206, 110, 54]);
for (const [bx, by, br] of [[120, 130, 8], [150, 116, 6], [252, 124, 7]] as const)
  ring(bx, by, br, br, 3, [140, 200, 214], 0.9);

// ---- Wall clock, top right ----
disc(836, 176, 92, WOOD_D);
disc(836, 176, 78, CREAM);
for (let k = 0; k < 12; k++) {
  const t = (k / 12) * Math.PI * 2;
  disc(836 + Math.sin(t) * 64, 176 - Math.cos(t) * 64, k % 3 === 0 ? 6 : 3.5, GREY_D);
}
stroke(836, 176, 836, 124, 9, INK);
stroke(836, 176, 884, 196, 7, INK);
disc(836, 176, 9, RED);

// ---- Shelf with potted plant ----
box(742, 392, 982, 410, WOOD_D);
poly([[818, 392], [902, 392], [888, 322], [832, 322]], [196, 96, 64]);
box(826, 308, 894, 330, [216, 116, 76]);
for (const [lx, ly, lr] of [[838, 286, 30], [884, 282, 34], [860, 248, 36],
                            [822, 252, 24], [900, 246, 24]] as const)
  disc(lx, ly, lr, [74, 158, 92]);
disc(858, 272, 26, [96, 182, 110]);

// ---- Wooden table ----
box(0, 690, W, H, WOOD);
box(0, 690, W, 706, [204, 146, 94]);
for (let y = 772; y < H; y += 82) box(0, y, W, y + 5, WOOD_D, 0.55);
for (const [gx, gy, gl] of [[120, 740, 180], [560, 820, 220], [180, 900, 150],
                            [700, 950, 200], [60, 980, 240]] as const)
  stroke(gx, gy, gx + gl, gy + 4, 4, WOOD_D, 0.35);

// Soft shadow under the suspect
ell(405, 952, 265, 46, [90, 56, 32], 0.35);

// ---- Coffee puddle (the crime scene) ----
ell(768, 892, 205, 58, COFFEE);
ell(700, 876, 120, 38, COFFEE_L, 0.55);
ell(838, 904, 96, 30, COFFEE_L, 0.4);
stroke(640, 880, 760, 868, 7, WHITE, 0.35);
stroke(800, 910, 900, 902, 6, WHITE, 0.3);
for (const [dx, dy, dr] of [[566, 858, 13], [596, 918, 10], [952, 856, 12],
                            [978, 916, 9], [700, 952, 11], [872, 956, 8]] as const)
  ell(dx, dy, dr, dr * 0.55, COFFEE, 0.9);

// ---- Curled tail with stripes, tucked left of the puddle ----
arc(548, 884, 86, 58, 46, -0.5, 3.4, GREY);
arc(548, 884, 86, 58, 46, 0.6, 1.0, GREY_D);
arc(548, 884, 86, 58, 46, 1.8, 2.2, GREY_D);
arc(548, 884, 86, 58, 46, 2.9, 3.25, GREY_D);

// ---- Body ----
ell(400, 742, 212, 222, GREY);
ell(400, 786, 128, 162, CREAM);
// Body side stripes
for (const sy of [700, 756, 812]) {
  stroke(206, sy, 258, sy + 16, 13, GREY_D, 0.8);
  stroke(594, sy, 542, sy + 16, 13, GREY_D, 0.8);
}
// Feet
ell(282, 938, 86, 40, GREY);
ell(522, 938, 86, 40, GREY);
for (const fx of [250, 282, 314, 490, 522, 554])
  stroke(fx, 916, fx, 940, 6, GREY_D, 0.7);
// Coffee stain on the right foot — Exhibit A
ell(548, 930, 42, 22, COFFEE, 0.75);
ell(522, 918, 20, 12, COFFEE, 0.6);

// ---- Head ----
poly([[268, 356], [300, 176], [392, 286]], GREY);
poly([[532, 356], [500, 176], [408, 286]], GREY);
poly([[292, 330], [312, 220], [366, 292]], PINK);
poly([[508, 330], [488, 220], [434, 292]], PINK);
disc(400, 436, 188, GREY);
// Forehead tabby stripes
for (const [sx, sy, ex] of [[352, 272, 344], [400, 262, 400], [448, 272, 456]] as const)
  stroke(sx, sy, ex, sy + 52, 13, GREY_D, 0.85);
// Cheek stripes
stroke(238, 452, 300, 466, 11, GREY_D, 0.75);
stroke(244, 500, 302, 502, 11, GREY_D, 0.75);
stroke(562, 452, 500, 466, 11, GREY_D, 0.75);
stroke(556, 500, 498, 502, 11, GREY_D, 0.75);
// Muzzle
ell(400, 516, 112, 72, CREAM);
// Huge innocent eyes, gazing up and away from the evidence
for (const ex of [326, 474]) {
  ell(ex, 436, 46, 58, WHITE);
  ell(ex - 10, 420, 34, 44, GREEN);
  ell(ex - 13, 414, 17, 27, INK);
  disc(ex - 22, 398, 10, WHITE);
  disc(ex + 2, 432, 5, WHITE, 0.9);
}
// Raised worried brows
arc(326, 372, 44, 26, 8, 3.5, 5.9, GREY_D);
arc(474, 372, 44, 26, 8, 3.5, 5.9, GREY_D);
// Nose and tiny "who, me?" mouth
poly([[382, 500], [418, 500], [400, 522]], PINK);
arc(382, 524, 20, 14, 6, 0.3, 2.6, INK);
arc(418, 524, 20, 14, 6, 0.5, 2.9, INK);
// Blush
ell(268, 512, 34, 18, PINK, 0.55);
ell(532, 512, 34, 18, PINK, 0.55);
// Whiskers
for (const [x0, y0, x1, y1] of [[300, 500, 176, 478], [300, 524, 182, 530],
                                [300, 546, 196, 576], [500, 500, 624, 478],
                                [500, 524, 618, 530], [500, 546, 604, 576]] as const)
  stroke(x0, y0, x1, y1, 5, WHITE, 0.85);

// ---- Raised surrender paws with pink toe beans ----
stroke(258, 656, 196, 512, 74, GREY);
stroke(542, 656, 612, 512, 74, GREY);
for (const [pxx, pyy] of [[188, 472], [620, 472]] as const) {
  disc(pxx, pyy, 58, GREY);
  disc(pxx, pyy, 50, CREAM);
  ell(pxx, pyy + 14, 24, 18, PINK);
  for (const [tx, ty] of [[-34, -22], [-12, -34], [12, -34], [34, -22]] as const)
    ell(pxx + tx, pyy + ty, 10, 13, PINK);
}
// Tremble arcs beside the paws
arc(188, 472, 84, 84, 7, 2.6, 3.7, GREY_D, 0.7);
arc(188, 472, 104, 104, 7, 2.7, 3.6, GREY_D, 0.45);
arc(620, 472, 84, 84, 7, 5.7, 6.8, GREY_D, 0.7);
arc(620, 472, 104, 104, 7, 5.8, 6.7, GREY_D, 0.45);

// ---- Halo of innocence ----
ring(400, 196, 118, 30, 17, GOLD);
ring(400, 196, 118, 30, 6, [255, 226, 140]);
sparkle(268, 168, 20, GOLD);
sparkle(536, 158, 24, GOLD);
sparkle(486, 226, 14, GOLD);

// ---- Nervous sweat drops ----
for (const [sx, sy] of [[196, 330], [606, 318]] as const) {
  poly([[sx, sy - 34], [sx + 17, sy + 8], [sx - 17, sy + 8]], [140, 206, 236]);
  disc(sx, sy + 8, 17, [140, 206, 236]);
  disc(sx - 6, sy + 2, 5, WHITE, 0.9);
}

// ---- The tipped red mug ----
poly([[742, 700], [906, 724], [906, 824], [742, 838]], RED);
poly([[742, 700], [906, 724], [906, 752], [742, 732]], RED_D, 0.55);
ell(742, 769, 40, 70, RED_D);
ell(742, 769, 30, 58, COFFEE);
ell(736, 748, 16, 30, COFFEE_L, 0.7);
// Handle, now uselessly on top
arc(848, 700, 52, 34, 17, 3.2, 6.1, RED);
arc(848, 700, 52, 34, 6, 3.4, 5.9, RED_D, 0.6);
// White paw badge on the mug
disc(836, 782, 34, WHITE, 0.95);
pawPrint(836, 786, 0.85, RED, 1);
// Last dribble escaping the rim into the puddle
stroke(724, 812, 712, 862, 10, COFFEE, 0.9);
disc(712, 868, 9, COFFEE);

// ---- Wet paw prints walking away from the scene ----
pawPrint(612, 936, 1.0, COFFEE, 0.75);
pawPrint(520, 972, 0.95, COFFEE, 0.55);
pawPrint(424, 994, 0.9, COFFEE, 0.38);

// A few sparkles of pure innocence
sparkle(140, 640, 16, GOLD);
sparkle(668, 300, 15, GOLD);
sparkle(920, 540, 17, GOLD);

// Steam wisps still rising off the fresh spill
function wisp(cx: number, baseY: number, h: number, phase: number): void {
  for (let t = 0; t <= 1; t += 0.02) {
    const x = cx + Math.sin(t * 7 + phase) * 16 * (0.4 + t);
    disc(x, baseY - t * h, 5 - t * 2, WHITE, 0.26 * (1 - t * 0.6));
  }
}
wisp(664, 850, 110, 0.8);
wisp(884, 856, 126, 2.6);
// Scattered coffee beans on the table
for (const [bx, by, rot] of [[120, 856, 0.4], [168, 884, 1.2], [652, 792, 0.9],
                             [958, 782, 0.2], [96, 946, 1.6]] as const) {
  ell(bx, by, 15, 10, COFFEE);
  stroke(bx - Math.cos(rot) * 11, by - Math.sin(rot) * 7,
         bx + Math.cos(rot) * 11, by + Math.sin(rot) * 7, 4, COFFEE_L, 0.9);
}

// ---- PNG encoder (CRC32 + zlib, 8-bit RGB, filter 0) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // truecolor RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'entry.png');
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} ${W}x${H} ${png.length} bytes`);
