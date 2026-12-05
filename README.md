# Happy Birthday, Rawenti (pixel platformer)

A small pixel-art platformer made with [KAPLAY](https://kaplayjs.com) and [Vite](https://vite.dev).
She plays through 5 levels, collects hearts and 22 birthday candles, and finds him at the end.

## Run it

Needs Node.js 22 (`nvm use` in this folder picks it up from `.nvmrc`).

```bash
npm install
npm run dev        # open the URL it prints (usually http://localhost:5173)
```

The game is locked behind a countdown until `UNLOCK_AT` in `src/dialogue.js` (her computer's local time).
While testing, add the secret word `?1gt0v9a5` to the URL to skip the lock (it is `PREVIEW_KEY` in `src/main.js`), and `&level=3` to jump to a level:
`http://localhost:5173/?1gt0v9a5&level=5`

Build a static version you can host anywhere (Netlify, GitHub Pages, itch.io) or open from a folder:

```bash
npm run build      # output in dist/
npm run preview    # check the built version locally
```

## Controls

Arrows or A/D to move, Space / Up / W to jump (tap for a short hop), Down / S in the air for the Booty Bump.

## Where to change things

- `src/dialogue.js`: every line of text, her name, age, the unlock time and the ending.
- `src/levels.js`: the 5 levels as text grids. The legend is at the top of the file.
- `public/sprites/duo_spritesheet.png`: the characters at 1x (20x40 frames, 4 columns x 6 rows). `duo_spritesheet_4x.png` is the original.
- `public/placeholders/*.png`: placeholder art. Replace a file with real art of the same name and size.
- `src/sfx.js`: the synthesized sound effects.

The game renders at 320x180 and is scaled up by a whole number, so pixels stay square and text stays sharp.
The pixel font is Tiny5 (SIL Open Font License, `public/fonts/tiny5-OFL.txt`).
