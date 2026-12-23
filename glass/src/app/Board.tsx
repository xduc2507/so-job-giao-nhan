// Quy trình: thanh công cụ (Lọc, Gọn/Đủ, Việc của tôi / người), dải Hôm nay và nút + đầu cột.
// Cột, thẻ lô là tấm phẳng, vẫn màu theo bước, thẻ trễ đỏ cả thẻ. 19/12/2026: các nút trong bảng thôi dùng kính thật (FlatButton),
// theo Apple: kính chỉ cho lớp điều hướng; dải tên bước trên điện thoại vẫn là tab kính.
import { GlassTabs } from '@/components/liquid-glass'
import { FlatButton, flatClass } from './flat'
import { useEffect } from 'react'
import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu'
import { Icon } from './icons'
import { defineSlot } from './slots'
import { useDom, useMedia } from './legacy'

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
      <FlatButton
        size="sm"
        className={s.n || s.on ? 'bg-[#0A6FE0] text-white' : 'bg-white/80 text-neutral-800'}
        icon={<Icon name="filter" />}
        iconPosition="start"
        aria-expanded={s.on}
        onClick={() => q('#content [data-kbf]')?.click()}
      >
        {s.n ? `Lọc (${s.n})` : 'Lọc'}
      </FlatButton>
      <GlassTabs
        aria-label="Kiểu thẻ"
        size="sm"
        value={s.gon ? '1' : '0'}
        onValueChange={(v) => q(`#content [data-kgon="${v}"]`)?.click()}
        options={[['1', 'Gọn'], ['0', 'Đủ']].map(([v, t]) => ({ value: v, 'aria-label': t, label: <span className={(v === '1') === s.gon ? '' : 'text-[#2F403A]'}>{t}</span> }))}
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
      <FlatButton
        size="sm"
        className={s.mine ? 'bg-[#0A6FE0] text-white' : 'bg-white/80 text-neutral-800'}
        icon={<Icon name="user" />}
        iconPosition="start"
        aria-pressed={s.mine}
        onClick={() => q('#fMine')?.click()}
      >
        {s.mineLabel}
      </FlatButton>
      {!s.whoHidden && (
        <GlassDropdownMenu>
          <GlassDropdownMenuTrigger asChild aria-label="Xem việc của">
            <button type="button" className={flatClass('sm', '!px-3.5')}>
              {s.opts.find((o) => o.value === (s.who || '__all'))?.label ?? 'Mọi người'}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5 opacity-60" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
            </button>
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
    <FlatButton
      size="sm"
     
      className="w-8 !px-0 bg-white text-[#24423A]"
      aria-label={`Tạo job ở cột ${st}`}
      title={`Tạo job ở cột “${st}”`}
      icon={<Icon name="plus" />}
      onClick={(e) => { e.stopPropagation(); q(`#content [data-addcol="${CSS.escape(st)}"]`)?.click() }}
    />
  )
}

// Dải Hôm nay (Gấp · Cần làm · Xe · Chờ HQ · Chờ khách · Xong · Việc vặt · Hạn treo · Lịch · Tờ khai): mỗi mục một nút kính, bấm hộ nút cũ.
function Tdb({ el }: { el: HTMLElement }) {
  const ph = useMedia('(max-width: 780px)')
  const s = useDom(() => {
    const bar = el.parentElement
    if (!bar) return { c: [] as { k: string; ic: string; t: string; t0: string; n: string; on: boolean; zero: boolean; title: string; kind: string }[] }
    const c = [...bar.querySelectorAll<HTMLButtonElement>(':scope>button.tdb-c, :scope>button.tdb-x, :scope>button.tdb-t')].map((b) => ({
      k: b.classList.contains('tdb-t') ? 'go:' + (b.dataset.tdgo ?? '') : 'td:' + (b.dataset.kbtd ?? ''),
      kind: b.classList.contains('tdb-t') ? 't' : b.classList.contains('tdb-x') ? 'x' : 'c',
      ic: b.querySelector('svg')?.outerHTML ?? '',
      t: (b.querySelector('.tdb-t1')?.textContent ?? [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')).trim(),
      t0: (b.querySelector('.tdb-t0')?.textContent ?? '').trim(),
      n: (b.querySelector('b')?.textContent ?? '').trim(),
      on: b.classList.contains('on'),
      zero: b.classList.contains('zero'),
      title: b.title || b.getAttribute('aria-label') || '',
    }))
    return { c }
  })
  const press = (k: string) => {
    const bar = el.parentElement
    const [a, v] = [k.slice(0, 2), k.slice(3)]
    const b = bar?.querySelector<HTMLButtonElement>(a === 'go' ? `:scope>[data-tdgo="${v}"]` : `:scope>[data-kbtd="${v}"]`)
    b?.click()
  }
  let sp = false
  return (
    <>
      {s.c.map((c) => {
        const red = c.k === 'td:bad' && !c.zero
        const tone = c.on ? 'bg-[#0B63D9] text-white' : c.zero ? 'bg-white/45 text-[#4A5B54]' : red ? 'bg-[#FFE3E6] text-[#A10D20]' : 'bg-white text-[#10261F]'
        const lead = c.kind === 't' && !sp ? (sp = true, <span key="sp" className="flex-[1_0_4px]" />) : null
        if (c.kind === 'x') return <FlatButton key={c.k} size="sm" className="sjg-tdb w-8 !px-0 bg-white/80 text-[#0A6FE0]" aria-label="Bỏ lọc" title="Bỏ lọc" onClick={() => press(c.k)}>✕</FlatButton>
        return [lead,
          <FlatButton key={c.k} size="sm" className={`sjg-tdb shrink-0 !px-2.5 !text-[13px] ${tone}`} title={c.title || undefined} aria-pressed={c.kind === 'c' ? c.on : undefined} onClick={() => press(c.k)}>
            <span className="inline-flex items-center gap-1.5">
              <span className={`inline-flex ${c.on ? '' : c.kind === 't' ? 'text-[#0A6FE0]' : red ? 'text-[#C4142B]' : c.k === 'td:done' && !c.zero ? 'text-[#16803C]' : 'opacity-60'}`} dangerouslySetInnerHTML={{ __html: c.ic }} />
              <span>{ph || c.zero ? c.t0 || c.t : c.t}</span>
              {c.n && <b className={`min-w-5 rounded-full px-1.5 text-center text-[12px] leading-5 tabular-nums ${c.on ? 'bg-white/25' : c.zero ? '' : red ? 'bg-[#FF383C] text-white [text-shadow:0_.5px_1.5px_rgba(125,0,10,.62)]' : c.kind === 't' ? 'bg-[#0A6FE0]/12 text-[#0A4FA8]' : 'bg-black/[0.07]'}`}>{c.n}</b>}
            </span>
          </FlatButton>]
      })}
    </>
  )
}

// Điện thoại: dải tên bước trên bảng (mỗi lần thấy 1 cột) thành tab kính; ống kính trượt theo cột đang xem.
function KbPg({ el }: { el: HTMLElement }) {
  const s = useDom(() => {
    const pg = el.parentElement
    const bs = pg ? [...pg.querySelectorAll<HTMLButtonElement>(':scope>button[data-kbpg]')] : []
    const on = bs.findIndex((b) => b.classList.contains('on'))
    const fil = !!document.querySelector('#main .tdb-on, #main.tdb-on')
    return {
      on: String(Math.max(0, on)),
      o: bs.map((b) => ({ i: b.dataset.kbpg ?? '', t: [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim(), n: (b.querySelector('i')?.textContent ?? '').trim(), c: b.style.getPropertyValue('--c'), has: fil && b.classList.contains('td-has') })),
    }
  })
  useEffect(() => {
    const go = (smooth: boolean) => {
      const pg = el.parentElement
      const it = el.querySelectorAll<HTMLElement>('[data-slot=segmented-control-item]')[+s.on]
      if (!pg || !it || !pg.clientWidth) return
      const a = pg.getBoundingClientRect(), b = it.getBoundingClientRect()
      pg.scrollTo({ left: pg.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: smooth ? 'smooth' : 'auto' })
    }
    const r = requestAnimationFrame(() => go(true)), t = setTimeout(() => go(false), 400)
    return () => { cancelAnimationFrame(r); clearTimeout(t) }
  }, [s.on, s.o.length, el])
  if (!s.o.length) return null
  return (
    <GlassTabs
      aria-label="Các bước quy trình"
      size="sm"
      value={s.on}
      onValueChange={(v) => el.parentElement?.querySelector<HTMLButtonElement>(`:scope>button[data-kbpg="${v}"]`)?.click()}
      options={s.o.map((o) => ({
        value: o.i,
        'aria-label': o.t,
        label: (
          <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${String(o.i) === String(s.on) ? '' : 'text-[#2F403A]'}`}>
            <span className="size-2 shrink-0 rounded-full" style={{ background: o.c || '#0A6FE0' }} />
            {o.t}
            <b className={`min-w-5 rounded-full px-1.5 text-center text-[11.5px] leading-5 tabular-nums ${o.has ? 'bg-[#0A6FE0] text-white' : 'bg-black/[0.07]'}`}>{o.n}</b>
          </span>
        ),
      }))}
    />
  )
}

defineSlot('kbpg', (el) => <KbPg el={el} />)
defineSlot('tdb', (el) => <Tdb el={el} />)
defineSlot('kbtools', () => <KbTools />)
defineSlot('who', () => <Who />)
defineSlot('addcol', (el) => <AddCol st={el.dataset.st ?? ''} />)
