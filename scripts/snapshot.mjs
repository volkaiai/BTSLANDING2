// Refreshes the bundled fallback shown when live feeds are unreachable.
import { writeFileSync } from 'node:fs'
import * as d from '../src/data.js'
const coins = await d.fetchCoins()
const [global, perps, candles, fng, ls, etf, avgRsi] = await Promise.all([
  d.fetchGlobal(), d.fetchPerps(coins), d.fetchCandles(), d.fetchFng(), d.fetchLongShort(), d.fetchEtf(), d.fetchAvgRsi()])
const snap = { at: Date.now(), global, coins: coins.slice(0, 60), perps: perps.slice(0, 70), candles, fng, ls, etf, avgRsi }
writeFileSync(new URL('../src/snapshot.json', import.meta.url), JSON.stringify(snap))
console.log(global, fng, ls, avgRsi, perps.length, perps.slice(0, 14).map((p) => p.sym + ' ' + p.ch24.toFixed(1)).join(', '), coins.slice(0, 9).map((c) => c.sym).join())
