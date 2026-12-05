// Character spritesheet: 4 columns x 6 rows of 20x40 px frames (1x export of duo_spritesheet_4x.png,
// mirrored so the characters face right by default, with a 1px bounce on the walk passing frames).
// Rows: him idle (2) / him walk (4) / him jump (2) / her idle (2) / her walk (4) / her jump (2).
// Frame index = row * 4 + column.
export const CHARACTERS = {
  him: { idle: [0, 1], walk: [4, 7], jump: [8, 9] },
  her: { idle: [12, 13], walk: [16, 19], jump: [20, 21] },
};

const range = ([from, to]) => ({ from, to });

export function loadAssets(k) {
  const anims = {};
  for (const [id, a] of Object.entries(CHARACTERS)) {
    anims[`${id}-idle`] = { ...range(a.idle), loop: true, speed: 2 };
    anims[`${id}-walk`] = { ...range(a.walk), loop: true, speed: 10 };
    anims[`${id}-jump`] = { ...range(a.jump), loop: false, speed: 6 };
  }
  k.loadSprite("duo", "sprites/duo_spritesheet.png", { sliceX: 4, sliceY: 6, anims });

  // Pixel font (Tiny5, SIL Open Font License, see public/fonts/tiny5-OFL.txt)
  k.loadFont("pixel", "fonts/tiny5.woff", { size: 8, filter: "nearest" });
  k.loadFont("pixel16", "fonts/tiny5.woff", { size: 16, filter: "nearest" });

  // Placeholder art: replace any of these files with real art of the same name and size.
  for (const name of ["heart", "ground", "dirt", "platform", "cloud", "giftbox", "spring", "door", "cake"]) {
    k.loadSprite(name, `placeholders/${name}.png`);
  }
  k.loadSprite("worry", "placeholders/worry.png", { sliceX: 2, anims: { float: { from: 0, to: 1, loop: true, speed: 3 } } });
  k.loadSprite("candle", "placeholders/candle.png", { sliceX: 2, anims: { flicker: { from: 0, to: 1, loop: true, speed: 6 } } });
  k.loadSprite("flag", "placeholders/flag.png", { sliceX: 2 });
}
