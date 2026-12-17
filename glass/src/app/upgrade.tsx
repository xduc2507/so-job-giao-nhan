// Nâng cấp chung cho các màn còn lại (Việc vặt, Chat, Email, Báo cáo, Lịch, Cài đặt, hộp thoại):
// nút chính → nút kính xanh, nút ở chân hộp thoại → nút kính, nhóm chọn (Cả nhóm / Của tôi…) → tab kính.
// Nút cũ vẫn nằm trong trang (ẩn), nút kính bấm hộ nên phím Enter, form, mọi xử lý cũ giữ nguyên.
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { createRoot, type Root } from 'react-dom/client'
import { useDom } from './legacy'

type Kind = 'primary' | 'plain' | 'seg'
const RULES: [string, Kind][] = [
  ['.vv-seg', 'seg'],
  ['.sm-mode', 'seg'],
  ['.np-seg', 'seg'],
  ['.sm-fw:not(:has(>button:nth-child(6)))', 'seg'],
  ['#content button.primary:not(.kc *):not(.sjg-root *)', 'primary'],
  ['.overlay button.primary:not(.sjg-root *)', 'primary'],
  ['.modal .mrow>button.primary', 'primary'],
  ['.modal .mrow>button:not(.primary):not([hidden])', 'plain'],
  ['.overlay .mrow>button:not(.primary)', 'plain'],
]

const html = (el: Element) => el.innerHTML
function UpButton({ el, kind }: { el: HTMLButtonElement; kind: Kind }) {
  const s = useDom(() => ({ h: html(el), dis: el.disabled, bad: el.classList.contains('bad') || el.classList.contains('danger'), sm: el.classList.contains('sm'), on: el.classList.contains('on'), title: el.title, hid: el.hidden }))
  if (s.hid) return null
  const tone = kind === 'primary' ? (s.bad ? 'bg-[#E0242E] text-white' : 'bg-[#0A6FE0] text-white') : s.bad ? 'bg-[#E0242E]/10 text-[#C4141C]' : 'bg-black/[0.06] text-neutral-800'
  return (
    <GlassButton size={s.sm ? 'sm' : 'md'} material="tinted" className={`sjg-up ${tone}`} disabled={s.dis} title={s.title || undefined} onClick={(e) => { e.preventDefault(); el.click() }}>
      <span className="inline-flex items-center gap-1.5" dangerouslySetInnerHTML={{ __html: s.h }} />
    </GlassButton>
  )
}

function UpSeg({ el }: { el: HTMLElement }) {
  const s = useDom(() => {
    const bs = [...el.querySelectorAll<HTMLButtonElement>(':scope>button')]
    return { o: bs.map((b, i) => ({ value: String(i), h: b.innerHTML, label: (b.textContent ?? '').trim() })), on: String(Math.max(0, bs.findIndex((b) => b.classList.contains('on') || b.getAttribute('aria-selected') === 'true'))) }
  })
  return (
    <GlassTabs
      aria-label={el.getAttribute('aria-label') || 'Chọn'}
      size="sm"
      value={s.on}
      onValueChange={(v) => el.querySelectorAll<HTMLButtonElement>(':scope>button')[+v]?.click()}
      options={s.o.map((o) => ({ value: o.value, 'aria-label': o.label, label: <span className="inline-flex items-center gap-1.5 [&_em]:not-italic [&_em]:opacity-60 [&_b]:ml-0.5 [&_b]:opacity-60 [&_i]:not-italic [&_i]:min-w-[18px] [&_i]:h-[18px] [&_i]:px-1 [&_i]:rounded-full [&_i]:bg-[#E0242E] [&_i]:text-white [&_i]:text-[11px] [&_i]:leading-[18px] [&_i]:text-center [&_i]:font-bold" dangerouslySetInnerHTML={{ __html: o.h }} /> }))}
    />
  )
}

const roots = new Map<HTMLElement, [Root, HTMLElement]>()
let queued = false
function pass() {
  queued = false
  for (const [el, [r, host]] of roots) if (!el.isConnected || !host.isConnected) { roots.delete(el); r.unmount(); host.remove(); delete el.dataset.sjgUp }
  for (const [sel, kind] of RULES) {
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      if (roots.has(el) || el.closest('.sjg-root')) return
      const host = document.createElement('span')
      host.className = 'sjg-root sjg-host'
      el.before(host)
      el.dataset.sjgUp = ''
      const r = createRoot(host)
      roots.set(el, [r, host])
      r.render(kind === 'seg' ? <UpSeg el={el} /> : <UpButton el={el as HTMLButtonElement} kind={kind} />)
    })
  }
}
export function startUpgrade() {
  pass()
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(pass) } }).observe(document.body, { childList: true, subtree: true })
}
