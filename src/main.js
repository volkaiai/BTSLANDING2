import './style.css'
import * as D from './data.js'
import snapshot from './snapshot.json'
import { createWorld, CAST } from './world.js'
import { createScore } from './score.js'

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/* Formatting */
const usd = (v) => v == null ? '--' : v >= 1000 ? '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : v >= 1 ? '$' + v.toFixed(2) : '$' + v.toPrecision(4).replace(/e-(\d+)/, 'e-$1')
const big = (v) => { if (v == null) return '--'; const a = Math.abs(v), [d, u] = a >= 1e12 ? [1e12, 'T'] : a >= 1e9 ? [1e9, 'B'] : a >= 1e6 ? [1e6, 'M'] : [1e3, 'K']; return `${v < 0 ? '−' : ''}$${(a / d).toFixed(a / d >= 100 ? 0 : 2)}${u}` }
const pct = (v, n = 2) => v == null || !isFinite(v) ? '--' : `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(n)}%`
const tone = (v) => (v == null ? '' : v >= 0 ? 'up' : 'down')
const put = (k, v) => $$(`[data-v="${k}"]`).forEach((e) => (e.textContent = v))

const S = structuredClone(snapshot), live = {}
S.spot = null
let world = null, ledgerSeen = false

/* Captions */
$('#cast').innerHTML = CAST.map((c, i) => `<div class="cap coin${i % 2 ? ' flip' : ''}" data-from="${(((i + 0.14) / 6) * 0.8).toFixed(3)}" data-to="${(((i + 0.86) / 6) * 0.8).toFixed(3)}" data-sym="${c}"></div>`).join('') + '<div class="cap gate" data-from=".835" data-to=".935"><h2>Behind this door, <span data-v="mcap2">--</span></h2></div>'
function captions() {
  for (const e of $$('[data-sym]')) { const p = S.perps.find((q) => q.sym === e.dataset.sym); if (p) e.innerHTML = `<h3 class="sr">${esc(p.sym)}</h3><h2>${esc(p.sym === 'BNB' ? 'BNB' : p.name)}</h2><p class="price">${usd(p.price)}</p><p class="chg ${tone(p.ch24)}">${pct(p.ch24)} today</p><dl><div><dt>Market cap</dt><dd>${big(p.mcap)}</dd></div><div><dt>24h futures volume</dt><dd>${big(p.vol)}</dd></div></dl>` }
}
function numbers() {
  const b = S.perps.find((p) => p.sym === 'BTC')
  put('btcd', S.global.btcd.toFixed(1) + '%'); put('ethd', S.global.ethd.toFixed(1) + '%'); put('mcap', big(S.global.mcap)); put('mcap2', big(S.global.mcap).replace('T', ' trillion')); put('vol', big(S.global.vol))
  if (b) { put('btcp', usd(b.price)); put('btcc', pct(b.ch24) + ' today'); $('[data-v=btcc]').className = 'chg ' + tone(b.ch24); put('oi', big(b.oi)); put('funding', pct(b.funding, 4)) }
  put('ls', S.ls.toFixed(1) + '%'); put('rsi', S.avgRsi.toFixed(1)); put('breadth', Math.round((S.perps.filter((p) => p.ch24 > 0).length / S.perps.length) * 100) + '%')
  const c = S.candles.map((k) => k.c), lo = Math.min(...c), hi = Math.max(...c)
  $('#spark').innerHTML = `<svg viewBox="0 0 300 74" preserveAspectRatio="none" role="img" aria-label="Bitcoin price over the last 72 hours, from ${usd(c[0])} to ${usd(c.at(-1))}"><polyline fill="none" stroke="#ffc65c" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${c.map((v, i) => `${((i / (c.length - 1)) * 300).toFixed(1)},${(70 - ((v - lo) / (hi - lo || 1)) * 66).toFixed(1)}`).join(' ')}"/></svg>`
  world?.setBoard(S.perps.slice(0, 12).map((p) => [p.sym, usd(p.price), pct(p.ch24), pct(p.funding, 4), big(p.vol), big(p.oi)]))
}
const MOOD = [[25, 'Extreme fear', 'The rings are running hot.'], [45, 'Fear', 'The rings are restless.'], [55, 'Neutral', 'The rings are in balance.'], [75, 'Greed', 'The rings are turning easily.'], [101, 'Extreme greed', 'The rings barely make a sound.']]
let moodManual = false
function mood(v, first) {
  const [, w, t] = MOOD.find((m) => v < m[0]); $('#moodWord').textContent = w
  $('#moodText').textContent = moodManual ? `At ${v} out of 100. ${t}` : `The Fear & Greed Index reads ${v} out of 100 today. ${t}`
  $('#mood').value = v; $('#mood').setAttribute('aria-valuetext', `${v}, ${w}`); $('#moodReset').hidden = !moodManual; world?.setMood(v, first)
}

let win = '24h', winReq = 0
async function movers() {
  const id = ++winReq
  let rows = S.perps.slice(0, 50).map((p) => ({ sym: p.sym, name: p.name, price: p.price, ch: p.ch24 }))
  try {
    S.spot ??= await D.fetchSpot(S.coins)
    rows = win === '24h' ? S.spot.slice(0, 50).map((p) => ({ sym: p.sym, price: p.price, ch: p.ch24 })) : await D.fetchWindow(win, S.spot)
  } catch (e) { if (win !== '24h') { win = '24h'; press('#winSeg', win); $('#winSeg legend').textContent = 'That window is unavailable, showing 24h' } }
  if (id !== winReq) return
  const s = rows.filter((r) => isFinite(r.ch)).sort((a, b) => b.ch - a.ch), up = s.filter((r) => r.ch > 0).slice(0, 7), down = s.filter((r) => r.ch < 0).slice(-7).reverse()
  const li = (r) => `<li><b>${esc(r.sym)}</b><span>${usd(r.price)}</span><span class="${tone(r.ch)}">${pct(r.ch)}</span></li>`
  $('#upList').innerHTML = up.slice(0, 6).map(li).join('') || '<li>No coin is up in this window</li>'
  $('#downList').innerHTML = down.slice(0, 6).map(li).join('') || '<li>No coin is down in this window</li>'
  world?.setMovers(up, down)
}

/* Table */
const COLS = {
  perp: [['name', 'Asset'], ['price', 'Price', usd], ['ch24', '24h', pct, 1], ['funding', 'Funding rate', (v) => pct(v, 4), 1], ['vol', '24h volume', big], ['mcap', 'Market cap', big], ['oi', 'Open interest', big], ['oi1', 'OI 1h', pct, 1], ['oi24', 'OI 24h', pct, 1]],
  spot: [['name', 'Asset'], ['price', 'Price', usd], ['ch24', '24h', pct, 1], ['vol', '24h volume', big], ['mcap', 'Market cap', big]],
}
let mkt = 'perp', sort = ['vol', -1], shown = 12
const oiCache = new Map(), oiBusy = new Set()
function table() {
  const cols = COLS[mkt], q = $('#find').value.trim().toLowerCase()
  $('#grid thead').innerHTML = `<tr>${cols.map(([k, l]) => `<th scope="col"${sort[0] === k ? ` aria-sort="${sort[1] < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-k="${k}">${l}</button></th>`).join('')}</tr>`
  let rows = ((mkt === 'perp' ? S.perps : S.spot) || []).map((r) => ({ ...r, ...(mkt === 'perp' ? oiCache.get(r.id) : 0) })).filter((r) => !q || r.sym.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
  const [k, dir] = sort
  rows.sort((a, b) => k === 'name' ? dir * a.name.localeCompare(b.name) : a[k] == null ? 1 : b[k] == null ? -1 : dir * (a[k] - b[k]))
  const total = rows.length; rows = rows.slice(0, shown)
  $('#grid tbody').innerHTML = rows.map((r) => `<tr>${cols.map(([c, , f, t]) => c === 'name' ? `<td><b>${esc(r.sym)}</b><small>${esc(r.name)}</small></td>` : `<td class="${t ? tone(r[c]) : ''}">${f(r[c])}</td>`).join('')}</tr>`).join('')
    || `<tr><td class="empty" colspan="${cols.length}">${q ? `No coin matches “${esc(q)}”. Try a symbol such as SOL.` : 'Spot prices are not available right now. Switch to Futures.'}</td></tr>`
  $('#more').hidden = total <= shown
  if (mkt === 'perp' && ledgerSeen) rows.filter((r) => !oiCache.has(r.id) && !oiBusy.has(r.id)).forEach(async (r) => {
    oiBusy.add(r.id)
    try { const o = await D.fetchOiChange(r.id); oiCache.set(r.id, { oi1: o.h1, oi24: o.h24 }) } catch { oiCache.set(r.id, {}) }
    oiBusy.delete(r.id); if (!oiBusy.size) table()
  })
}

/* ETF flows */
function etf() {
  const days = new Map(), funds = new Set()
  for (const r of S.etf) { if (r.flow == null) continue; funds.add(r.ticker); (days.get(r.date) || days.set(r.date, {}).get(r.date))[r.ticker] = r.flow }
  const nice = (d, o = { day: 'numeric', month: 'short' }) => new Date(d + 'T12:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
  const list = [...days].sort((a, b) => a[0].localeCompare(b[0])).slice(-15).map(([d, f]) => ({ d, f, label: nice(d), t: Object.values(f).reduce((a, b) => a + b, 0) }))
  if (!list.length) { $('#etfNote').textContent = 'ETF flows are not available right now. They update after the US market closes.'; $('#etfOpen').hidden = true; return }
  const sum = list.reduce((a, b) => a + b.t, 0), F = [...funds].sort()
  $('#etfNote').innerHTML = `Each bar is $10 million. Gold came in, red went out. Over ${list.length} trading days the net is <b>${big(Math.abs(sum))} ${sum >= 0 ? 'in' : 'out'}</b>, from the funds that report to this feed: ${esc(F.join(', '))}.`
  world?.setEtf(list)
  $('#etfGrid').innerHTML = `<thead><tr><th scope="col">Date</th>${F.map((f) => `<th scope="col">${esc(f)}</th>`).join('')}<th scope="col">Total</th></tr></thead><tbody>${list.slice().reverse().map((x) => `<tr><td>${nice(x.d, { day: 'numeric', month: 'short', year: 'numeric' })}</td>${[...F.map((f) => x.f[f]), x.t].map((v) => `<td class="${tone(v)}">${v == null ? '--' : (v > 0 ? '+' : '') + big(v)}</td>`).join('')}</tr>`).join('')}</tbody>`
}

function feed() {
  const keys = ['perps', 'global', 'candles', 'fng', 'ls', 'etf', 'avgRsi'], ok = keys.filter((k) => live[k]).length
  const when = new Date(snapshot.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  $('#feed').textContent = ok === keys.length ? `Live prices, updated ${new Date().toLocaleTimeString('en-GB')}` : live.perps ? `Live prices, updated ${new Date().toLocaleTimeString('en-GB')}. Some other figures are saved from ${when}.` : `Live feeds are unreachable. Showing figures saved on ${when}.`
}

/* Loading */
const grab = async (k, fn) => { try { S[k] = await fn(); live[k] = true } catch (e) { console.warn(`${k} feed unavailable:`, e.message); live[k] = false } }
function paint(all) {
  captions(); numbers(); table(); feed(); world?.setHeat(S.perps)
  if (all) { etf(); mood(S.fng.value, true); world?.setTreasury(S.coins, S.global.mcap) }
}
const boot = Promise.all([(async () => { await grab('coins', D.fetchCoins); await grab('perps', () => D.fetchPerps(S.coins)) })(), grab('global', D.fetchGlobal), grab('candles', D.fetchCandles), grab('fng', D.fetchFng), grab('ls', D.fetchLongShort), grab('etf', D.fetchEtf), grab('avgRsi', D.fetchAvgRsi)])
await Promise.race([Promise.all([document.fonts.load('800 80px "Mona Sans Variable"', 'BTC+0%'), document.fonts.load('400 40px Marcellus', 'Bitcoin')]), new Promise((r) => setTimeout(r, 2500))])
await new Promise((r) => setTimeout(r, 60)) // let the loader paint before the mint starts work
try { world = createWorld($('#stage'), { reduced }) } catch (e) { console.warn('3D view unavailable', e) }

setInterval(async () => { if (document.hidden) return; await Promise.all([grab('perps', () => D.fetchPerps(S.coins)), grab('candles', D.fetchCandles)]); paint(false) }, 15000)
setInterval(async () => { if (document.hidden) return; S.spot = null; await grab('ls', D.fetchLongShort); oiCache.clear(); movers(); table() }, 120000)

/* Controls */
function press(sel, k) { $$(`${sel} button`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)) }
const seg = (sel, fn) => $(sel).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press(sel, b.dataset.k); fn(b.dataset.k) } })
seg('#heatSeg', (k) => world?.setHeatMetric(k))
seg('#winSeg', (k) => { win = k; $('#winSeg legend').textContent = 'Change over'; movers() })
seg('#mktSeg', async (k) => { mkt = k; sort = ['vol', -1]; shown = 12; if (k === 'spot' && !S.spot) try { S.spot = await D.fetchSpot(S.coins) } catch {} table() })
$('#find').addEventListener('input', table)
$('#more').addEventListener('click', () => { shown += 12; table() })
$('#grid thead').addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k) return; sort = [k, sort[0] === k ? -sort[1] : k === 'name' ? 1 : -1]; table(); $(`#grid thead [data-k="${k}"]`).focus() })
$('#mood').addEventListener('input', (e) => { moodManual = true; mood(+e.target.value) })
$('#moodReset').addEventListener('click', () => { moodManual = false; mood(S.fng.value); $('#mood').focus() })
$('#etfOpen').addEventListener('click', () => { stop(); $('#etfDialog').showModal() })
const logo = $('.logo img'), noLogo = () => logo.replaceWith('BitTradeScanner'); logo.addEventListener('error', noLogo); if (logo.complete && !logo.naturalWidth) noLogo()

/* Play the film */
const score = createScore(); let playing = false, reelY = 0
const end = () => document.documentElement.scrollHeight - innerHeight
function sound(v) { score.toggle(v); $('#soundBtn').textContent = score.on ? 'Sound on' : 'Sound off'; $('#soundBtn').setAttribute('aria-pressed', score.on) }
function start() { if (scrollY > end() - 40) scrollTo({ top: 0, behavior: 'instant' }); playing = true; reelY = scrollY; document.body.classList.add('playing'); $('#playBtn').textContent = 'Pause' }
function stop() { if (!playing) return; playing = false; document.body.classList.remove('playing'); $('#playBtn').textContent = 'Play' }
world?.onCue((k) => { score.hit(k); if (k === 'strike') document.body.classList.add('struck') }); if (!world) document.body.classList.add('struck')
$('#play').addEventListener('click', () => { sound(true); world?.strike(); score.hit('strike'); setTimeout(start, 1400) }); $('#playBtn').addEventListener('click', () => (playing ? stop() : start())); $('#soundBtn').addEventListener('click', () => sound())
addEventListener('wheel', stop, { passive: true }); addEventListener('touchmove', stop, { passive: true })
addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Escape', 'Tab'].includes(e.key)) stop() })
$$('.bar a[href^="#"]').forEach((a) => a.addEventListener('click', stop))

/* Pointer */
const tip = $('#tip'); let mx = 0, my = 0; const row = (a, b) => `<div><span>${a}</span><span>${b}</span></div>`
world?.onHover((i) => {
  tip.classList.toggle('on', !!i); if (!i) return
  tip.innerHTML = i.kind === 'perp' ? `<strong>${esc(i.name)}</strong>${row('Price', usd(i.price))}${row('24h change', pct(i.ch24))}${row('24h volume', big(i.vol))}${row('Open interest', big(i.oi))}${row('Funding rate', pct(i.funding, 4))}` : `<strong>${esc(i.sym)}</strong>${row('Price', usd(i.price))}${row('Change', pct(i.ch))}`
  tip.style.transform = `translate(${Math.max(8, Math.min(mx + 18, innerWidth - tip.offsetWidth - 12))}px,${Math.min(my + 18, innerHeight - tip.offsetHeight - 12)}px)`
})
const aim = (e) => { mx = e.clientX; my = e.clientY; e.target.closest?.('a,button,input,.ledger,dialog') ? world?.pointer(null) : world?.pointer(mx, my) }
addEventListener('pointermove', (e) => e.pointerType === 'mouse' && aim(e), { passive: true }); addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && aim(e), { passive: true })
document.documentElement.addEventListener('pointerleave', () => world?.pointer(null)); addEventListener('touchmove', () => world?.pointer(null), { passive: true })

/* Every frame */
const caps = $$('.cap').map((e) => ({ e, s: e.closest('section'), a: +e.dataset.from, b: +e.dataset.to })), navs = $$('.bar nav a'), ledger = $('#derivatives')
function stage() {
  const rects = new Map(); for (const c of caps) { let r = rects.get(c.s); if (!r) rects.set(c.s, (r = c.s.getBoundingClientRect())); const p = -r.top / Math.max(r.height - innerHeight, 1); c.e.classList.toggle('on', p >= c.a && p <= c.b && r.top < innerHeight * 0.3 && r.bottom > innerHeight * 0.7) }
  const lr = ledger.getBoundingClientRect(); document.body.classList.toggle('reading', lr.top < 0 && lr.bottom > innerHeight * 0.5)
  $('#head').style.transform = `scaleX(${scrollY / Math.max(end(), 1)})`
  if (!ledgerSeen && ledger.getBoundingClientRect().top < innerHeight * 1.5) { ledgerSeen = true; table() }
  let id = 'top'; for (const [e, q] of rects) if (q.top < innerHeight * 0.5) id = e.id; score.scene(id)
  let cur = null; navs.forEach((a) => { if ($(a.hash).getBoundingClientRect().top < innerHeight * 0.4) cur = a }); navs.forEach((a) => (a === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
}
let rz, lw = innerWidth; const relayout = () => { clearTimeout(rz); rz = setTimeout(() => { world?.layout(); if (Math.abs(innerWidth - lw) > 40) { lw = innerWidth; world?.setHeat(S.perps); numbers(); movers() } }, 120) }
addEventListener('resize', relayout); new ResizeObserver(relayout).observe($('main'))
let prev = performance.now(), ly = scrollY
function tick(now) {
  const dt = Math.min((now - prev) / 1000, 0.05); prev = now
  if (playing) { const r = ledger.getBoundingClientRect(), quick = r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.6 ? 1.5 : 1; reelY += dt * innerHeight * 0.4 * quick; scrollTo({ top: reelY, behavior: 'instant' }); if (reelY >= end()) stop() }
  score.motion(Math.abs(scrollY - ly) / Math.max(dt, 0.001) / innerHeight, world && world.stats.cam[1] < 0); ly = scrollY
  stage(); world?.frame(dt); requestAnimationFrame(tick)
}
const ready = await Promise.race([boot.then(() => true), new Promise((r) => setTimeout(r, 2500))])
if (!ready) boot.then(() => { paint(true); movers() })
paint(true); await Promise.race([movers(), new Promise((r) => setTimeout(r, 2500))])
world?.layout(); world?.frame(0.001); world?.warm(); if (!world) document.body.classList.add('flat')
document.body.classList.remove('loading'); world?.begin(); prev = performance.now(); requestAnimationFrame(tick)
if (import.meta.env.DEV) window.__world = world
