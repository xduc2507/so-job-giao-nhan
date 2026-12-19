// Thông báo nhỏ: GlassToaster thay cho #toast cũ. App cũ vẫn gọi toast(chữ, {kind, act, fn}) như trước.
import { GlassToaster, toast as glassToast } from '@/components/liquid-glass/glass-toast'
import { useEffect, useState } from 'react'
import { useMedia } from './legacy'

// body có lớp này không (has-detail: đang mở phiếu lô), theo dõi khi app cũ đổi lớp
function useBodyClass(name: string) {
  const [on, setOn] = useState(() => document.body.classList.contains(name))
  useEffect(() => {
    const read = () => setOn(document.body.classList.contains(name))
    const mo = new MutationObserver(read)
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    read()
    return () => mo.disconnect()
  }, [name])
  return on
}

export function Toasts() {
  // máy tính: góc dưới phải. Điện thoại: ở đáy, ngay trên thanh tab (cao 68) hoặc trên thanh nút của phiếu lô (cao 110),
  // để không che nút tìm, chuông, + ở đầu trang (19/12)
  const desk = useMedia('(min-width:1024px)')
  const detail = useBodyClass('has-detail')
  return <GlassToaster side="bottom" align={desk ? 'end' : 'center'} offset={desk ? 16 : detail ? 120 : 78} aria-label="Thông báo nhỏ" title="Thông báo" labels={{ less: 'Thu gọn', clear: 'Xoá hết' }} />
}

type Opt = { kind?: string; act?: string; fn?: () => void }
export function legacyToast(t: unknown, o?: Opt) {
  o = o || {}
  const msg = String(t ?? '')
  const warn = o.kind === 'warn' || /^⚠/.test(msg)
  const clean = msg.replace(/^⚠\s*/, '')
  const duration = o.act ? 8000 : Math.min(12000, Math.max(3500, msg.length * 55))
  const opts = { title: clean, duration, ...(o.act ? { action: { label: o.act, onAction: () => { try { o!.fn?.() } catch { /* app cũ tự ghi lỗi */ } } } } : {}) }
  return warn ? glassToast.warning(opts) : o.kind === 'ok' ? glassToast.success(opts) : glassToast(opts)
}
