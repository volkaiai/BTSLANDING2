// Contact sheet for reviewing the film in dev: import('/scripts/sheet.js').then(m => m.sheet([['top', 0], ['coins', .5]]))
export const go = (id, at) => { document.documentElement.style.scrollBehavior = 'auto'; const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY + at * (at < 0 ? innerHeight : Math.max(e.offsetHeight - innerHeight, 0))); __world.settle() }
export function sheet(list, cols = 4) {
  const s = document.getElementById('sheet') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'sheet' })), W = innerWidth, H = innerHeight; s.width = W; s.height = H
  s.style.cssText = `position:fixed;inset:0;z-index:99;width:${W}px;height:${H}px;background:#000`
  const x = s.getContext('2d'), src = document.getElementById('stage'), w = W / cols, h = (w * H) / W; x.font = '15px sans-serif'
  list.forEach(([id, at, t], i) => { go(id, at); if (t != null) __world.dbg.strike(t); for (let k = 0; k < (t != null ? 2 : 26); k++) __world.frame(0.05); x.drawImage(src, (i % cols) * w, Math.floor(i / cols) * h, w - 3, h - 3); x.fillStyle = '#fff'; x.fillText(`${id} ${at}`, (i % cols) * w + 6, Math.floor(i / cols) * h + 18) })
}
export const clear = () => document.getElementById('sheet')?.remove()
