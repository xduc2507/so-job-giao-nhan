// Quy trình: thanh công cụ (Lọc, Gọn/Đủ, Việc của tôi / người) và nút + đầu cột bằng kính.
// Cột, thẻ lô là tấm phẳng (theo hướng dẫn: kính chỉ đặt lên nút điều khiển), vẫn màu theo bước, thẻ trễ đỏ cả thẻ.
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu'
import { Icon } from './icons'
import { defineSlot } from './slots'
import { useDom } from './legacy'

const q = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)

function KbTools() {
  const s = useDom(() => {
    const f = q('#content [data-kbf]')
    const n = (f?.textContent ?? '').match(/\((\d+)\)/)?.[1] ?? ''
    return { f: !!f, on: f?.getAttribute('aria-expanded') === 'true', n, gon: !!q('#content [data-kgon="1"].on') }
  })
  if (!s.f) return null
  return (
    <span className="inline-flex items-center gap-2">
      <GlassButton
        size="sm"
        material="tinted"
        className={s.n || s.on ? 'bg-[#0A6FE0] text-white' : 'bg-white/80 text-neutral-800'}
        icon={<Icon name="filter" />}
        iconPosition="start"
        aria-expanded={s.on}
        onClick={() => q('#content [data-kbf]')?.click()}
      >
        {s.n ? `Lọc (${s.n})` : 'Lọc'}
      </GlassButton>
      <GlassTabs
        aria-label="Kiểu thẻ"
        size="sm"
        value={s.gon ? '1' : '0'}
        onValueChange={(v) => q(`#content [data-kgon="${v}"]`)?.click()}
        options={[{ value: '1', label: 'Gọn' }, { value: '0', label: 'Đủ' }]}
      />
    </span>
  )
}

function Who() {
  const s = useDom(() => {
    const m = q<HTMLButtonElement>('#fMine'), w = q<HTMLSelectElement>('#fWho')
    return {
      ok: !!m && !!w && !m.hidden,
      mine: !!m && (m.classList.contains('on') || m.getAttribute('aria-pressed') === 'true'),
      mineLabel: (m?.textContent ?? '').trim() || 'Việc của tôi',
      who: w?.value ?? '',
      opts: w ? [...w.options].map((o) => ({ value: o.value || '__all', label: o.textContent ?? '' })) : [],
      whoHidden: !w || w.hidden,
    }
  })
  if (!s.ok) return null
  return (
    <span className="inline-flex items-center gap-2">
      <GlassButton
        size="sm"
        material="tinted"
        className={s.mine ? 'bg-[#0A6FE0] text-white' : 'bg-white/80 text-neutral-800'}
        icon={<Icon name="user" />}
        iconPosition="start"
        aria-pressed={s.mine}
        onClick={() => q('#fMine')?.click()}
      >
        {s.mineLabel}
      </GlassButton>
      {!s.whoHidden && (
        <GlassDropdownMenu>
          <GlassDropdownMenuTrigger aria-label="Xem việc của" className="!h-8 !gap-1.5 !px-3.5 !text-[13px]">
            {s.opts.find((o) => o.value === (s.who || '__all'))?.label ?? 'Mọi người'}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5 opacity-60" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
          </GlassDropdownMenuTrigger>
          <GlassDropdownMenuContent align="end">
            {s.opts.map((o) => (
              <GlassDropdownMenuItem key={o.value} onSelect={() => {
                const w = q<HTMLSelectElement>('#fWho'); if (!w) return
                w.value = o.value === '__all' ? '' : o.value
                w.dispatchEvent(new Event('change', { bubbles: true }))
              }}>
                <span className={o.value === (s.who || '__all') ? 'font-bold text-[#0A6FE0]' : ''}>{o.label}</span>
              </GlassDropdownMenuItem>
            ))}
          </GlassDropdownMenuContent>
        </GlassDropdownMenu>
      )}
    </span>
  )
}

function AddCol({ st }: { st: string }) {
  return (
    <GlassButton
      size="sm"
      material="tinted"
      className="w-8 !px-0 bg-white/75 text-neutral-700"
      aria-label={`Tạo job ở cột ${st}`}
      title={`Tạo job ở cột “${st}”`}
      icon={<Icon name="plus" />}
      onClick={(e) => { e.stopPropagation(); q(`#content [data-addcol="${CSS.escape(st)}"]`)?.click() }}
    />
  )
}

defineSlot('kbtools', () => <KbTools />)
defineSlot('who', () => <Who />)
defineSlot('addcol', (el) => <AddCol st={el.dataset.st ?? ''} />)
