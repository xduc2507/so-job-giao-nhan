// Chỗ cắm linh kiện kính vào màn cũ: app cũ vẽ <span class="sjg-slot" data-sjg="tên" data-keep>.
// data-keep để bước vẽ lại (morphHTML) không xoá ruột; chỗ nào bị gỡ khỏi trang thì gỡ React theo.
import type { ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

type Make = (el: HTMLElement) => ReactNode
const KINDS: Record<string, Make> = {}
export const defineSlot = (name: string, make: Make) => { KINDS[name] = make }

const roots = new Map<HTMLElement, Root>()
let queued = false
function scan() {
  queued = false
  for (const [el, r] of roots) if (!el.isConnected) { roots.delete(el); r.unmount() }
  document.querySelectorAll<HTMLElement>('.sjg-slot[data-sjg]').forEach((el) => {
    if (roots.has(el)) return
    const make = KINDS[el.dataset.sjg!]
    if (!make) return
    const r = createRoot(el); roots.set(el, r); r.render(make(el))
  })
}
export function startSlots() {
  scan()
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(scan) } }).observe(document.body, { childList: true, subtree: true })
}
