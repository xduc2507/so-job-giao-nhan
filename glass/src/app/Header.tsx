// Thanh trên máy tính, dựng bằng linh kiện Liquid Glass. Hàng 40 px: mọi linh kiện cỡ md.
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassTabs } from '@/components/liquid-glass'
import { Icon } from './icons'
import { press, pressSpace, pressTab, useLegacy } from './legacy'

const TAB_ICON: Record<string, string> = { today: 'sun', team: 'chat', board: 'board', vv: 'note', list: 'list', mail: 'mail', report: 'chart', sum: 'table', od: 'cloud' }

const Count = ({ n, tone = 'red' }: { n: string; tone?: 'red' | 'gray' }) =>
  n ? <span className={`ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none tabular-nums ${tone === 'red' ? 'bg-[#FF3B30] text-white' : 'bg-black/10 text-neutral-700'}`}>{n}</span> : null

/** dãy tab chính: giữa thanh, ống kính trượt khi đổi tab */
export function HeadTabs() {
  const s = useLegacy()
  if (!s.tabs.length) return null
  return (
    <GlassTabs
      aria-label="Chọn màn hình"
      value={s.view || null}
      onValueChange={(v) => pressTab(String(v))}
      options={s.tabs.map((t) => ({
        value: t.value,
        label: <span className="inline-flex items-center whitespace-nowrap">{t.label}<Count n={t.badge === '•' ? '' : t.badge} /></span>,
        'aria-label': t.label,
      }))}
    />
  )
}

/** nhóm bên phải: đổi sổ, tìm / thông báo / cài đặt chung một khối kính, Lô mới là nút chính */
export function HeadActions() {
  const s = useLegacy()
  return (
    <div className="flex items-center gap-3">
      {s.space.on && (
        <div className="relative">
          <GlassTabs
            aria-label="Chọn sổ"
            value={s.space.cur}
            onValueChange={(v) => pressSpace(String(v))}
            options={[
              { value: 'team', icon: <Icon name="team" />, label: s.space.team ? <span className="sjg-dot">{s.space.team}</span> : null, 'aria-label': 'Sổ chung' },
              { value: 'mine', icon: <Icon name="lock" />, label: s.space.mine ? <span className="sjg-dot">{s.space.mine}</span> : null, 'aria-label': 'Việc riêng' },
            ]}
          />
        </div>
      )}
      <GlassButtonGroup aria-label="Công cụ" material="clear">
        <GlassButtonGroupItem reveal="Tìm" onClick={() => press('#btnFind')}><Icon name="search" /></GlassButtonGroupItem>
        {s.bell.on && (
          <GlassButtonGroupItem data-sjg-bell="" reveal="Thông báo" aria-expanded={s.bell.open} onClick={() => press('#nbell')}>
            <span className="relative inline-flex"><Icon name="bell" />{s.bell.n && <span className="sjg-dot">{s.bell.n}</span>}</span>
          </GlassButtonGroupItem>
        )}
        {s.settings && <GlassButtonGroupItem reveal="Cài đặt" onClick={() => press('#btnSettings')}><Icon name="gear" /></GlassButtonGroupItem>}
      </GlassButtonGroup>
      {s.manual && (
        <GlassButton material="tinted" className={s.mine ? 'bg-[#8B3FD6] text-white' : 'bg-[#0A6FE0] text-white'} icon={<Icon name="plus" />} iconPosition="start" onClick={() => press('#btnManual')}>
          Lô mới
        </GlassButton>
      )}
    </div>
  )
}
