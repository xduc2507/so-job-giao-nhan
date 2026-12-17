// Phiếu lô: dải mục (Tổng quan, Trao đổi, Lô hàng…), nhóm nút Nhắc tôi / Báo khách / Gấp và nút Chuyển tiếp bằng kính.
// Thanh bước, mốc, ô nhập vẫn là tấm phẳng; nút kính bấm hộ nút cũ (ẩn) nên mọi việc cũ giữ nguyên.
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassTabs } from '@/components/liquid-glass'
import { Icon } from './icons'
import { defineSlot } from './slots'
import { useDom } from './legacy'

function DNav({ host }: { host: HTMLElement }) {
  const nav = host.closest('nav.dnav') as HTMLElement | null
  const s = useDom(() => {
    const bs = nav ? [...nav.querySelectorAll<HTMLButtonElement>(':scope>button[data-dn]')] : []
    return { opts: bs.map((b) => ({ value: b.dataset.dn!, label: (b.textContent ?? '').trim() })), on: bs.find((b) => b.classList.contains('on'))?.dataset.dn ?? '-1' }
  })
  if (!nav || s.opts.length < 2) return null
  return (
    <GlassTabs
      aria-label="Mục trong phiếu"
      size="sm"
      value={s.on}
      onValueChange={(v) => nav.querySelector<HTMLButtonElement>(`:scope>button[data-dn="${v}"]`)?.click()}
      options={s.opts}
    />
  )
}

const ACT_ICON: Record<string, string> = { remind: 'alarm', custMsg: 'send', urgent: 'zap', share: 'team' }
function DActs({ host }: { host: HTMLElement }) {
  const row = host.parentElement
  const s = useDom(() => {
    const bs = row ? [...row.querySelectorAll<HTMLButtonElement>(':scope>button[data-act]')] : []
    return bs.map((b) => ({ act: b.dataset.act!, label: (b.textContent ?? '').replace(/^→\s*/, '').trim(), title: b.title, on: b.classList.contains('on') }))
  })
  if (!row || !s.length) return null
  return (
    <GlassButtonGroup aria-label="Thao tác với lô" size="sm">
      {s.map((a) => (
        <GlassButtonGroupItem
          key={a.act}
          title={a.title}
          aria-pressed={a.act === 'urgent' ? a.on : undefined}
          className={a.act === 'urgent' && a.on ? '!text-[#D70015]' : ''}
          onClick={() => row.querySelector<HTMLButtonElement>(`:scope>button[data-act="${a.act}"]`)?.click()}
        >
          <span className="inline-flex items-center gap-1.5 px-1 text-[13px] font-semibold"><Icon name={ACT_ICON[a.act] ?? 'plus'} />{a.label}</span>
        </GlassButtonGroupItem>
      ))}
    </GlassButtonGroup>
  )
}

function DGo({ host }: { host: HTMLElement }) {
  const btn = () => host.parentElement?.querySelector<HTMLButtonElement>(':scope>button[data-act="stpop"]')
  const open = useDom(() => btn()?.getAttribute('aria-expanded') === 'true')
  return (
    <GlassButton
      size="md"
      material="tinted"
      className="bg-[#0A6FE0] text-white"
      aria-haspopup="true"
      aria-expanded={open}
      icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }}><path d="m6 9 6 6 6-6" /></svg>}
      onClick={(e) => { e.stopPropagation(); btn()?.click() }}
    >
      Chuyển tiếp
    </GlassButton>
  )
}

defineSlot('dnav', (el) => <DNav host={el} />)
defineSlot('dacts', (el) => <DActs host={el} />)
defineSlot('dgo', (el) => <DGo host={el} />)
