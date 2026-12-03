// What each lesson stop looks like on the 3D journey map: a small building or landmark, drawn in
// code, chosen by the land it stands in and the road it is on. High roads get castles and towers,
// low roads get cave mouths, and the shared trail gets each land's own landmark.

const SIZE = 22;
const tri = (p, cx, top, rows, color, step = 1) => { for (let r = 0; r < rows; r++) p(cx - Math.floor(r * step), top + r, Math.floor(r * step) * 2 + 1, 1, typeof color === 'function' ? color(r) : color); };

const ART = {
  tent: (p) => { tri(p, 11, 6, 13, (r) => (r % 4 < 2 ? '#d9574a' : '#fff6e6'), 0.8); p(10, 12, 3, 7, '#5c3a2a'); p(11, 3, 1, 4, '#7a5a3a'); p(12, 3, 3, 2, '#ffd84a'); },
  cottage: (p) => { p(4, 11, 14, 8, '#f1e2c4'); tri(p, 11, 4, 8, '#c8554a', 1.1); p(3, 11, 16, 1, '#a8443c'); p(9, 13, 4, 6, '#7a5a3a'); p(5, 13, 3, 3, '#8fd0f0'); p(14, 13, 3, 3, '#8fd0f0'); p(15, 3, 2, 5, '#9a9aa4'); p(4, 18, 14, 1, '#cdbb98'); },
  cabin: (p) => { p(4, 11, 14, 8, '#a8744a'); for (let y = 12; y < 19; y += 2) p(4, y, 14, 1, '#8a5a34'); tri(p, 11, 5, 7, '#4f8a5b', 1.3); p(2, 11, 18, 1, '#3c6f48'); p(9, 13, 4, 6, '#5c3a2a'); p(14, 13, 3, 3, '#ffe9a8'); },
  barn: (p) => { p(4, 10, 14, 9, '#c0483c'); tri(p, 11, 4, 5, '#8a2f2a', 1.6); p(3, 9, 16, 2, '#8a2f2a'); p(8, 12, 6, 7, '#7a2a24'); p(8, 12, 6, 1, '#fff6e6'); p(10, 12, 1, 7, '#fff6e6'); p(13, 12, 1, 7, '#fff6e6'); p(10, 6, 2, 2, '#fff6e6'); },
  tower: (p) => { p(7, 6, 8, 13, '#b4b8c4'); p(6, 4, 2, 3, '#b4b8c4'); p(10, 4, 2, 3, '#b4b8c4'); p(14, 4, 2, 3, '#b4b8c4'); p(6, 6, 10, 2, '#9a9eac'); p(13, 8, 2, 11, '#9a9eac'); p(10, 14, 3, 5, '#5c4a3a'); p(9, 9, 2, 3, '#3a3f55'); p(11, 0, 1, 5, '#7a5a3a'); p(12, 0, 4, 2, '#e2574a'); },
  castle: (p) => { p(4, 9, 14, 10, '#b9bcc8'); p(2, 5, 5, 14, '#c6c9d4'); p(15, 5, 5, 14, '#c6c9d4'); for (const x of [2, 4, 6, 15, 17, 19]) p(x, 3, 1, 2, '#c6c9d4'); for (const x of [8, 10, 12, 14]) p(x, 7, 1, 2, '#b9bcc8'); p(5, 9, 2, 10, '#a3a6b3'); p(18, 5, 2, 14, '#a3a6b3'); p(9, 13, 4, 6, '#5c4a3a'); p(10, 12, 2, 1, '#5c4a3a'); p(3, 8, 2, 3, '#3a3f55'); p(16, 8, 2, 3, '#3a3f55'); p(11, 0, 1, 7, '#7a5a3a'); p(12, 0, 4, 3, '#4a7fd6'); },
  cave: (p) => { tri(p, 11, 5, 14, '#8d8794', 0.75); p(2, 14, 18, 5, '#8d8794'); p(7, 8, 4, 2, '#aaa5b0'); p(4, 15, 3, 1, '#aaa5b0'); p(7, 11, 8, 8, '#231c33'); p(8, 10, 6, 1, '#231c33'); p(9, 9, 4, 1, '#231c33'); p(6, 18, 10, 1, '#5d566a'); p(16, 12, 2, 2, '#6f6880'); p(13, 13, 1, 2, '#ffd84a'); },
  igloo: (p) => { p(3, 11, 16, 8, '#eef4f8'); p(5, 8, 12, 3, '#eef4f8'); p(8, 6, 6, 2, '#eef4f8'); for (let y = 9; y < 19; y += 3) p(3, y, 16, 1, '#cfdde6'); for (const x of [6, 11, 15]) p(x, 9, 1, 9, '#cfdde6'); p(8, 13, 6, 6, '#eef4f8'); p(9, 14, 4, 5, '#3b4a5c'); p(8, 13, 6, 1, '#cfdde6'); },
  lighthouse: (p) => { p(8, 6, 6, 13, '#fff6e6'); p(8, 9, 6, 2, '#e2574a'); p(8, 14, 6, 2, '#e2574a'); p(7, 4, 8, 2, '#3a3f55'); p(9, 2, 4, 2, '#ffe9a8'); tri(p, 11, 0, 2, '#e2574a', 1.5); p(10, 16, 2, 3, '#5c4a3a'); p(6, 18, 10, 1, '#9a9aa4'); },
  windmill: (p) => { p(8, 8, 6, 11, '#e9dcc0'); p(7, 13, 8, 6, '#e9dcc0'); tri(p, 11, 5, 3, '#b5524a', 1.6); p(10, 15, 2, 4, '#6b4a2b'); p(2, 6, 18, 1, '#7a5a3a'); p(11, 0, 1, 14, '#7a5a3a'); p(2, 4, 5, 2, '#fff6e6'); p(15, 7, 5, 2, '#fff6e6'); p(12, 0, 2, 5, '#fff6e6'); p(9, 9, 2, 5, '#fff6e6'); },
  shroom: (p) => { p(8, 11, 6, 8, '#f3ead8'); p(3, 6, 16, 5, '#d77fd0'); p(5, 4, 12, 2, '#d77fd0'); p(8, 3, 6, 1, '#d77fd0'); p(5, 6, 3, 2, '#ffffff'); p(13, 5, 2, 2, '#ffffff'); p(15, 8, 2, 2, '#ffffff'); p(3, 10, 16, 1, '#b05fb0'); p(10, 14, 2, 5, '#7a5a3a'); p(9, 12, 1, 2, '#ffe9a8'); p(12, 12, 1, 2, '#ffe9a8'); },
  darktower: (p) => { p(8, 5, 6, 14, '#5d4a80'); p(7, 3, 2, 3, '#5d4a80'); p(13, 3, 2, 3, '#5d4a80'); p(12, 5, 2, 14, '#463866'); tri(p, 11, 0, 3, '#8a4ac0', 1); p(10, 15, 2, 4, '#231c33'); p(9, 8, 2, 3, '#7df0e6'); p(6, 18, 10, 1, '#463866'); },
  pyramid: (p) => { for (let r = 0; r < 14; r++) { p(11 - r * 0.75 | 0, 5 + r, (r * 0.75 | 0) + 1, 1, '#f0c871'); p(12, 5 + r, r * 0.75 | 0, 1, '#d49f4c'); } p(10, 14, 3, 5, '#6b4a2b'); p(10, 13, 3, 1, '#b8894a'); },
  // Detours each have a building of their own, so the hill above Base Camp is not a row of the
  // same tower: a monster's den, a painter's easel, a pet's house, a speaker and a bandstand.
  den: (p) => { tri(p, 11, 5, 14, '#7a56b0', 0.75); p(2, 14, 18, 5, '#7a56b0'); p(6, 3, 2, 4, '#f4cf49'); p(14, 3, 2, 4, '#f4cf49'); p(7, 8, 3, 3, '#ffffff'); p(12, 8, 3, 3, '#ffffff'); p(8, 9, 1, 1, '#231c33'); p(13, 9, 1, 1, '#231c33'); p(6, 12, 10, 7, '#231c33'); for (const x of [7, 9, 11, 13]) p(x, 12, 1, 2, '#ffffff'); p(9, 17, 4, 2, '#e4619f'); },
  easel: (p) => { p(4, 2, 14, 13, '#7a5a3a'); p(5, 3, 12, 11, '#fff6e6'); p(7, 5, 3, 3, '#e2574a'); p(12, 5, 3, 4, '#3f7fd9'); tri(p, 10, 10, 3, '#f4cf49', 1); p(6, 15, 1, 4, '#7a5a3a'); p(15, 15, 1, 4, '#7a5a3a'); p(10, 15, 2, 4, '#5c4a3a'); },
  kennel: (p) => { p(5, 10, 12, 9, '#e8a35a'); tri(p, 11, 3, 7, '#3f7fd9', 1.1); p(3, 10, 16, 1, '#2f5fa8'); p(8, 12, 6, 7, '#3a2a1c'); p(9, 11, 4, 1, '#3a2a1c'); p(9, 14, 1, 1, '#ffffff'); p(12, 14, 1, 1, '#ffffff'); p(10, 16, 2, 1, '#e4619f'); p(5, 18, 12, 1, '#b97a3c'); },
  speaker: (p) => { p(5, 3, 12, 16, '#3a3f55'); p(6, 4, 10, 14, '#4a5070'); p(8, 5, 6, 5, '#231c33'); p(9, 6, 4, 3, '#9aa5b5'); p(10, 7, 2, 1, '#ffffff'); p(7, 11, 8, 7, '#231c33'); p(8, 12, 6, 5, '#9aa5b5'); p(10, 14, 2, 1, '#ffffff'); p(19, 7, 1, 3, '#f4cf49'); p(21, 6, 1, 5, '#f4cf49'); p(2, 7, 1, 3, '#f4cf49'); p(0, 6, 1, 5, '#f4cf49'); },
  bandstand: (p) => { tri(p, 11, 3, 6, (r) => (r % 2 ? '#8350c9' : '#f4cf49'), 1.6); p(2, 9, 18, 1, '#5a3a90'); p(3, 10, 1, 8, '#f6f1e3'); p(18, 10, 1, 8, '#f6f1e3'); p(2, 17, 18, 2, '#a8743f'); p(9, 11, 1, 5, '#231c33'); p(9, 11, 4, 1, '#231c33'); p(12, 11, 1, 4, '#231c33'); p(7, 15, 3, 2, '#231c33'); p(10, 14, 3, 2, '#231c33'); p(11, 0, 1, 3, '#7a5a3a'); p(12, 0, 3, 2, '#e2574a'); },
  theater: (p) => { p(3, 6, 16, 13, '#7a2a3a'); p(2, 4, 18, 3, '#f4cf49'); p(5, 7, 12, 10, '#231c33'); p(3, 7, 3, 12, '#c0483c'); p(16, 7, 3, 12, '#c0483c'); p(7, 9, 3, 4, '#f6f1e3'); p(8, 10, 1, 1, '#231c33'); p(12, 9, 3, 4, '#f6f1e3'); p(13, 10, 1, 1, '#231c33'); p(8, 12, 1, 1, '#e2574a'); p(13, 11, 1, 1, '#e2574a'); p(2, 18, 18, 1, '#a8743f'); },
  shrine: (p) => { p(5, 12, 12, 7, '#f1e2c4'); p(3, 10, 16, 2, '#c8554a'); p(5, 8, 12, 2, '#c8554a'); p(7, 6, 8, 2, '#c8554a'); p(9, 14, 4, 5, '#7a5a3a'); p(4, 18, 14, 1, '#9a9aa4'); p(11, 0, 1, 6, '#ffffff'); p(12, 0, 5, 3, '#ffd23f'); },
};

const urls = new Map();
/** The picture is this many art pixels square: the drawing with a pixel of outline all round. */
export const STOP_SIZE = SIZE + 2;
/** The row of the picture that stands on the ground, counted from the top. */
export const STOP_FOOT = SIZE - 2;
const OUTLINE = [38, 30, 52];
/**
 * A stop's picture as an image address. Each has a dark outline one pixel wide, and its right
 * side is a little darker than its left, so it stands out from any land as a solid thing lit
 * from the same side as the land is.
 */
export function stopArt(kind) {
  if (!urls.has(kind)) {
    const canvas = document.createElement('canvas');
    canvas.width = STOP_SIZE;
    canvas.height = STOP_SIZE;
    const g = canvas.getContext('2d');
    (ART[kind] || ART.cottage)((x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x + 1, y + 1, w, h); });
    const image = g.getImageData(0, 0, STOP_SIZE, STOP_SIZE);
    const d = image.data;
    const solid = new Uint8Array(STOP_SIZE * STOP_SIZE);
    for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 40 ? 1 : 0;
    const has = (x, y) => x >= 0 && y >= 0 && x < STOP_SIZE && y < STOP_SIZE && solid[y * STOP_SIZE + x] === 1;
    for (let y = 0; y < STOP_SIZE; y++) for (let x = 0; x < STOP_SIZE; x++) {
      const i = (y * STOP_SIZE + x) * 4;
      if (has(x, y)) {
        // The sun is on the left: the right-hand third is in shade, and the left edge is lit.
        const k = !has(x + 1, y) || !has(x + 2, y) ? 0.82 : !has(x - 1, y) ? 1.08 : 1;
        for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * k);
      } else if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) { d[i] = OUTLINE[0]; d[i + 1] = OUTLINE[1]; d[i + 2] = OUTLINE[2]; d[i + 3] = 255; }
    }
    g.putImageData(image, 0, 0);
    urls.set(kind, canvas.toDataURL('image/png'));
  }
  return urls.get(kind);
}

const DETOUR_STOPS = ['den', 'easel', 'kennel', 'speaker', 'bandstand', 'theater'];
// The landmark each land puts on the shared trail. More than one means they take turns.
const LANDMARK = {
  camp: ['tent', 'cottage', 'tent'], forest: ['cabin'], lake: ['lighthouse', 'cottage'], autumn: ['barn', 'cottage'], highland: ['tower', 'cabin'],
  snow: ['igloo', 'cabin', 'shrine'], alpine: ['windmill', 'cottage', 'barn'], grove: ['shroom'], crystal: ['shroom', 'darktower'], dusk: ['darktower', 'shroom'], desert: ['pyramid', 'tent', 'pyramid', 'tent', 'shrine'],
};
/**
 * Which building a stop is. `lane` is the road (below 0 is high, above 0 is low), `k` counts stops
 * along that road within the stage, and `summit` marks the last lesson of the core.
 */
export function stopKind({ lane, side, land, k = 0, summit = false, stop = '' }) {
  if (summit) return 'shrine';
  // A detour names its own building. One that does not takes turns through the detour buildings.
  if (side) return ART[stop] ? stop : DETOUR_STOPS[k % DETOUR_STOPS.length];
  if (lane >= 1) return 'cave';
  if (lane > 0) return k % 2 ? 'cabin' : 'cave';
  if (lane <= -1) return k % 2 ? 'tower' : 'castle';
  if (lane < 0) return k % 2 ? 'cabin' : 'cottage';
  const list = LANDMARK[land] || ['cottage'];
  return list[k % list.length];
}
export const STOP_KINDS = Object.keys(ART);

/**
 * Where each of `n` people stands at a stop, in page pixels from the first one. Up to three stand
 * in a line along the road. More stand in two rows, and more than six in three, each row a step
 * behind and a little to one side of the row in front, so a crowd is a huddle and never a pile,
 * and never spreads so far along the road that it covers the next stop. `row` counts from the
 * back, which is drawn first. `first` is the place nearest the stop in the front row.
 */
export function crowdSlots(n) {
  if (n <= 3) return { first: 0, slots: Array.from({ length: n }, (_, k) => ({ x: k * 19, y: 1, row: 0 })) };
  const rows = n <= 6 ? 2 : 3;
  const each = Math.ceil(n / rows);
  const depth = rows === 2 ? [-6, 5] : [-9, -2, 5];
  const slots = [];
  // The front row fills first, so the row at the back is the short one.
  for (let row = 0; row < rows; row++) {
    const here = Math.min(each, Math.max(0, n - (rows - 1 - row) * each));
    for (let k = 0; k < here; k++) slots.push({ x: (rows - 1 - row) * 6 + k * 17, y: depth[row], row });
  }
  return { first: slots.findIndex((s) => s.row === rows - 1), slots };
}
