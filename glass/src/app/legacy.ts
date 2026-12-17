// Cầu nối với app cũ: đọc trạng thái từ các nút cũ (vẫn nằm trong DOM, bị ẩn) và bấm hộ chúng.
// Nhờ vậy mọi việc app cũ làm khi bấm (đổi tab, đổi sổ, mở thông báo, tạo lô) giữ nguyên.
import { useSyncExternalStore } from 'react'

export type Tab = { value: string; label: string; badge: string }
export type Snap = {
  tabs: Tab[]; view: string
  space: { on: boolean; cur: string; team: string; mine: string }
  bell: { on: boolean; n: string; open: boolean }
  settings: boolean; manual: boolean; mine: boolean
}

const $ = (s: string) => document.querySelector<HTMLElement>(s)
const txt = (e: Element | null) => (e?.textContent ?? '').trim()
const shown = (e: Element | null) => !!e && !(e as HTMLElement).hidden

function read(): Snap {
  const tabs: Tab[] = []
  let view = ''
  document.querySelectorAll<HTMLButtonElement>('.tabs button[data-view]').forEach((b) => {
    if (b.hidden) return
    const badgeEl = b.querySelector('.cbadge:not([hidden]), .tbadge:not([hidden])')
    const label = [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()
    tabs.push({ value: b.dataset.view!, label, badge: badgeEl ? txt(badgeEl) || '•' : '' })
    if (b.classList.contains('on')) view = b.dataset.view!
  })
  const sp = $('#space')
  const spBtn = (v: string) => sp?.querySelector(`[data-space="${v}"]`)
  const bell = $('#nbell')
  return {
    tabs, view,
    space: {
      on: shown(sp) && !!spBtn('team'),
      cur: spBtn('mine')?.classList.contains('on') ? 'mine' : 'team',
      team: txt(spBtn('team')?.querySelector('.n') ?? null),
      mine: txt(spBtn('mine')?.querySelector('.n') ?? null),
    },
    bell: { on: shown(bell), n: shown($('#nbN')) ? txt($('#nbN')) : '', open: bell?.getAttribute('aria-expanded') === 'true' },
    settings: !!$('#btnSettings'), manual: shown($('#btnManual')),
    mine: document.body.classList.contains('space-mine'),
  }
}

let cache = ''
let snap: Snap = read()
const subs = new Set<() => void>()
let mo: MutationObserver | null = null
let raf = 0
function refresh() {
  raf = 0
  const s = read(); const k = JSON.stringify(s)
  if (k !== cache) { cache = k; snap = s }
  subs.forEach((f) => f())
}
function watch() {
  if (mo) return
  mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(refresh) })
  mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-expanded'], characterData: true })
}
export function useLegacy(): Snap {
  return useSyncExternalStore((f) => { watch(); subs.add(f); refresh(); return () => subs.delete(f) }, () => snap)
}

/** bấm hộ nút cũ */
export const press = (sel: string) => { $(sel)?.click() }
export const pressTab = (v: string) => press(`.tabs button[data-view="${v}"]`)
export const pressSpace = (v: string) => press(`#space [data-space="${v}"]`)

export function useMedia(q: string) {
  return useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia(q).matches)
}

/** đọc một mẩu trạng thái từ DOM cũ, cập nhật mỗi khi trang đổi (so sánh JSON để khỏi vẽ lại thừa) */
import { useEffect, useRef, useState } from 'react'
export function useDom<T>(read: () => T): T {
  const [v, setV] = useState<T>(read)
  const r = useRef(read); r.current = read
  const last = useRef(JSON.stringify(v))
  useEffect(() => {
    watch()
    const f = () => { const n = r.current(); const k = JSON.stringify(n); if (k !== last.current) { last.current = k; setV(n) } }
    subs.add(f); f()
    return () => { subs.delete(f) }
  }, [])
  return v
}
