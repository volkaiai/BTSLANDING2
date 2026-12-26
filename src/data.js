// Live market data. Every source is public, keyless and allows browser requests.
const BYBIT = 'https://api.bybit.com/v5/market'
const SPOT = 'https://data-api.binance.vision/api/v3'
const LORE = 'https://api.coinlore.net/api'

async function get(url, ms = 9000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.json()
}
const bybit = async (path) => {
  const j = await get(`${BYBIT}/${path}`)
  if (j.retCode !== 0) throw new Error(j.retMsg)
  return j.result.list
}

export async function fetchGlobal() {
  const [g] = await get(`${LORE}/global/`)
  return { mcap: +g.total_mcap, vol: +g.total_volume, btcd: +g.btc_d, ethd: +g.eth_d }
}
export async function fetchCoins() {
  const pages = await Promise.all([0, 100].map((s) => get(`${LORE}/tickers/?start=${s}&limit=100`)))
  const seen = new Set()
  return pages.flatMap((p) => p.data)
    .map((c) => ({ sym: c.symbol.toUpperCase(), name: c.name, mcap: +c.market_cap_usd, price: +c.price_usd }))
    .filter((c) => c.mcap > 0 && !seen.has(c.sym) && seen.add(c.sym))
}
// Perpetuals, matched to known coins so stock and commodity contracts are left out.
export async function fetchPerps(coins) {
  const by = new Map(coins.map((c) => [c.sym, c]))
  const out = []
  for (const t of await bybit('tickers?category=linear')) {
    if (!/^[A-Z0-9]+USDT$/.test(t.symbol)) continue
    const m = t.symbol.slice(0, -4).match(/^(1000000|10000|1000)?(.+)$/)
    const mult = +(m[1] || 1), sym = m[2], coin = by.get(sym)
    if (!coin) continue
    const price = +t.lastPrice / mult
    if (Math.abs(price / coin.price - 1) > 0.2) continue
    out.push({
      sym, name: coin.name, mcap: coin.mcap, id: t.symbol, price,
      ch24: +t.price24hPcnt * 100, ch1: (+t.lastPrice / +t.prevPrice1h - 1) * 100,
      funding: +t.fundingRate * 100, vol: +t.turnover24h, oi: +t.openInterestValue,
    })
  }
  return out.sort((a, b) => b.vol - a.vol)
}
export async function fetchCandles(sym = 'BTCUSDT', limit = 72) {
  const k = await get(`${SPOT}/klines?symbol=${sym}&interval=1h&limit=${limit}`)
  return k.map((d) => ({ t: d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4] }))
}
export async function fetchFng() {
  const { data: [d] } = await get('https://api.alternative.me/fng/?limit=1')
  return { value: +d.value, label: d.value_classification }
}
export async function fetchLongShort() {
  const [d] = await bybit('account-ratio?category=linear&symbol=BTCUSDT&period=5min&limit=1')
  return +d.buyRatio * 100
}
export async function fetchEtf() {
  const { data } = await get('https://xoomar.com/api/markets/etf-flows?asset=btc&days=30')
  return data.map((d) => ({ date: d.date, ticker: d.ticker, flow: d.flowUsd == null ? null : +d.flowUsd }))
}
export async function fetchSpot(coins) {
  const by = new Map(coins.map((c) => [c.sym, c]))
  const out = []
  for (const t of await get(`${SPOT}/ticker/24hr?type=MINI`, 15000)) {
    if (!t.symbol.endsWith('USDT') || !(+t.quoteVolume > 0)) continue
    const sym = t.symbol.slice(0, -4), coin = by.get(sym), price = +t.lastPrice
    if (!coin || Math.abs(price / coin.price - 1) > 0.2) continue
    out.push({ sym, name: coin.name, mcap: coin.mcap, price, ch24: (price / +t.openPrice - 1) * 100, vol: +t.quoteVolume })
  }
  return out.sort((a, b) => b.vol - a.vol)
}
// Rolling change over 5m, 30m, 4h or 12h for the most traded spot coins.
export async function fetchWindow(win, spot) {
  const syms = spot.slice(0, 50).map((s) => `${s.sym}USDT`)
  const rows = await get(`${SPOT}/ticker?windowSize=${win}&type=MINI&symbols=${encodeURIComponent(JSON.stringify(syms))}`)
  return rows.map((t) => ({ sym: t.symbol.slice(0, -4), price: +t.lastPrice, ch: (+t.lastPrice / +t.openPrice - 1) * 100 }))
}
export async function fetchOiChange(id) {
  const l = await bybit(`open-interest?category=linear&symbol=${id}&intervalTime=1h&limit=25`)
  const v = l.map((d) => +d.openInterest)
  return { h1: (v[0] / v[1] - 1) * 100, h24: v[24] ? (v[0] / v[24] - 1) * 100 : null }
}
export function rsi(closes, n = 14) {
  let up = 0, dn = 0
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0)
    if (i <= n) { up += u / n; dn += w / n } else { up = (up * (n - 1) + u) / n; dn = (dn * (n - 1) + w) / n }
  }
  return dn === 0 ? 100 : 100 - 100 / (1 + up / dn)
}
export async function fetchAvgRsi() {
  const s = ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'LINK']
  const all = await Promise.all(s.map((x) => fetchCandles(`${x}USDT`, 100)))
  return all.reduce((a, k) => a + rsi(k.map((d) => d.c)), 0) / s.length
}
