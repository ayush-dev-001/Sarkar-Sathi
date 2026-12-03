// 9x9 pixel icons used across the site (hero headline, cards, stickers).
// k ink · b harbour blue · w white · p light saffron · o saffron · g green · r red

export const PIXEL_COLORS: Record<string, string> = {
  k: "#1F2430",
  b: "#7DA3BB",
  w: "#FFFFFF",
  p: "#F2C79A",
  o: "#E39B5B",
  g: "#3F7D5C",
  r: "#D9534F",
};

export const ICONS: Record<string, string[]> = {
  plane: ["........k", "......kkb", "....kkwkb", "..kkwwkb.", "kkwwwkbb.", "..kkkbb..", "....kb...", "....k....", "........."],
  phone: ["..kkkkk..", "..kwwwk..", "..kbbbk..", "..kbwbk..", "..kbbbk..", "..kbbbk..", "..kwkwk..", "..kkkkk..", "........."],
  passport: [".kkkkkkk.", ".kbbbbbk.", ".kbbobbk.", ".kbowobk.", ".kbbobbk.", ".kbbbbbk.", ".kbwwwbk.", ".kbbbbbk.", ".kkkkkkk."],
  wheat: ["....o....", "...o.o...", "....o....", "...o.o...", "..o.o.o..", "...ogo...", "....g....", "...ggg...", "..g.g.g.."],
  hospital: [".kkkkkkk.", ".kwwwwwk.", ".kwwrwwk.", ".kwrrrwk.", ".kwwrwwk.", ".kwwwwwk.", ".kwwkwwk.", ".kwwkwwk.", "kkkkkkkkk"],
  rupee: [".........", "kkkkkkkkk", "kgggggggk", "kggwwwggk", "kgwwkwwgk", "kggwwwggk", "kgggggggk", "kkkkkkkkk", "........."],
  house: ["....k....", "...kok...", "..koook..", ".koooook.", "kkkkkkkkk", ".kwwwwwk.", ".kwbwbwk.", ".kwwkwwk.", ".kkkkkkk."],
  document: [".kkkkk...", ".kwwwkk..", ".kwwwwkk.", ".kwkkkwk.", ".kwwwwwk.", ".kwkkkwk.", ".kwwwwwk.", ".kwkkwwk.", ".kkkkkkk."],
  flame: ["....o....", "...oo....", "...oro...", "..orrro..", "..orwro..", "..orwro..", ".kkkkkkk.", ".kbbbbbk.", ".kkkkkkk."],
  cap: [".........", "....k....", "..kkbkk..", "kkbbbbbkk", "..kkbkk.k", "..kbbbk.k", "..kbbbk.o", "...kkk...", "........."],
  bank: ["....k....", "..kkokk..", "kkoooookk", "kkkkkkkkk", ".kwkwkwk.", ".kwkwkwk.", ".kwkwkwk.", "kkkkkkkkk", "........."],
};

export function pixelSvg(name: string): string {
  const rows = ICONS[name];
  let rects = "";
  rows.forEach((row, y) => {
    for (let x = 0; x < 9; x++) {
      const c = row[x];
      if (c && c !== "." && PIXEL_COLORS[c]) {
        rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PIXEL_COLORS[c]}"/>`;
      }
    }
  });
  return `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
