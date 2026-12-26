# BitTradeScanner: the market, minted in gold

A scroll-driven 3D film built from live market data (Vite and three.js).

- `npm run dev` starts it at http://localhost:5173
- `npm run build` writes the site to `dist/`, ready for any static host
- `npm run snapshot` refreshes the saved figures used when live feeds are down

| File | What it holds |
|---|---|
| `src/world.js` | The film: `SHOTS` is the camera path, followed by each set |
| `src/sets.js` | The places: nave, vault door, lava cliffs, night sky, sun, strike sparks |
| `src/mint.js` | Engraves the coins: metals, emblems, studio lighting |
| `src/shaders.js` | Marble, molten gold, smoke, lens and colour grade |
| `src/score.js` | The synthesised soundtrack |
| `src/data.js` | Live feeds |
| `src/main.js` | Captions, tables, controls, film mode |
| `index.html`, `src/style.css` | Words and layout |

In dev, `scripts/sheet.js` draws a contact sheet of any moments in the film; its first line shows how.
