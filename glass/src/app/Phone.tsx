// Điện thoại: nút góc trên và thanh tab đáy bằng Liquid Glass (bấm hộ nút cũ, mọi hành vi giữ nguyên).
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassTabs } from '@/components/liquid-glass'
import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuSeparator, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu'
import { Icon } from './icons'
import { press, pressSpace, pressTab, useLegacy } from './legacy'

const ICON: Record<string, string> = { today: 'sun', team: 'chat', board: 'board', vv: 'note', list: 'list', mail: 'mail', report: 'chart', sum: 'table', od: 'cloud' }
const SHORT: Record<string, string> = { team: 'Chat', board: 'Quy trình', vv: 'Việc vặt', mail: 'Email', today: 'Hôm nay', report: 'Báo cáo', sum: 'Tổng hợp', list: 'Danh sách', od: 'OneDrive' }
const PRIMARY = ['team', 'board', 'vv', 'mail']

export function PhoneActions() {
  const s = useLegacy()
  return (
    <div className="flex items-center gap-2">
      {s.space.on && (
        <GlassTabs
          aria-label="Chọn sổ"
          size="sm"
          value={s.space.cur}
          onValueChange={(v) => pressSpace(String(v))}
          options={[
            { value: 'team', icon: <Icon name="team" />, label: s.space.team ? <span className="sjg-dot">{s.space.team}</span> : null, 'aria-label': 'Sổ chung' },
            { value: 'mine', icon: <Icon name="lock" />, label: s.space.mine ? <span className="sjg-dot">{s.space.mine}</span> : null, 'aria-label': 'Việc riêng' },
          ]}
        />
      )}
      {s.bell.on && (
        <GlassButtonGroup aria-label="Thông báo" material="clear">
          <GlassButtonGroupItem data-sjg-bell="" aria-label="Thông báo" onClick={() => press('#nbell')}>
            <span className="relative inline-flex"><Icon name="bell" />{s.bell.n && <span className="sjg-dot">{s.bell.n}</span>}</span>
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      )}
      {s.manual && (
        <GlassButton material="tinted" aria-label="Tạo lô mới" className={`w-10 !px-0 ${s.mine ? 'bg-[#8B3FD6]' : 'bg-[#0A6FE0]'} text-white`} icon={<Icon name="plus" />} onClick={() => press('#btnManual')} />
      )}
    </div>
  )
}

export function PhoneBar() {
  const s = useLegacy()
  const all = s.tabs.map((t) => t.value)
  const main = PRIMARY.filter((v) => all.includes(v))
  const rest = s.tabs.filter((t) => !main.includes(t.value))
  const inRest = rest.some((t) => t.value === s.view)
  const badge = (v: string) => { const b = s.tabs.find((t) => t.value === v)?.badge; return b && b !== '•' ? b : '' }
  return (
    <nav aria-label="Chuyển màn" className="flex items-center justify-center gap-2 px-2">
      <GlassTabs
        aria-label="Chuyển màn"
        size="lg"
        value={inRest ? null : s.view || null}
        onValueChange={(v) => pressTab(String(v))}
        options={main.map((v) => ({
          value: v,
          'aria-label': SHORT[v],
          label: (
            <span className="relative flex w-[50px] flex-col items-center gap-0.5 leading-none">
              <span className="flex [&_svg]:size-[21px]"><Icon name={ICON[v] + (!inRest && v === s.view ? 'Fill' : '')} /></span>
              <span className="text-[10.5px] font-semibold">{SHORT[v]}</span>
              {badge(v) && <span className="sjg-dot" style={{ top: -4, right: 6 }}>{badge(v)}</span>}
            </span>
          ),
        }))}
      />
      {/* lớp sjg-menu báo cho Toasts.tsx nhấc thông báo lên trên menu, nếu không nó đè mất mục Tìm kiếm, Cài đặt (01/01/2027) */}
      <GlassDropdownMenu onOpenChange={(o) => document.body.classList.toggle('sjg-menu', o)}>
        <GlassDropdownMenuTrigger aria-label="Thêm" className={`!h-12 !w-12 !px-0 [&_svg]:size-[22px] ${inRest ? '!text-[#0A6FE0]' : ''}`}><Icon name={inRest ? ICON[s.view] : 'list'} /></GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent side="top" align="end">
          {rest.map((t) => (
            <GlassDropdownMenuItem key={t.value} onSelect={() => pressTab(t.value)}>{t.label}</GlassDropdownMenuItem>
          ))}
          <GlassDropdownMenuSeparator />
          <GlassDropdownMenuItem onSelect={() => press('#btnFind')}>Tìm kiếm</GlassDropdownMenuItem>
          {s.settings && <GlassDropdownMenuItem onSelect={() => press('#btnSettings')}>Cài đặt</GlassDropdownMenuItem>}
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    </nav>
  )
}
