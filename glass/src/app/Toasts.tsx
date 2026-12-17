// Thông báo nhỏ: GlassToaster thay cho #toast cũ. App cũ vẫn gọi toast(chữ, {kind, act, fn}) như trước.
import { GlassToaster, toast as glassToast } from '@/components/liquid-glass/glass-toast'
import { useMedia } from './legacy'

export function Toasts() {
  // điện thoại: thả từ trên xuống (đáy là thanh tab); máy tính: góc dưới phải
  const desk = useMedia('(min-width:1024px)')
  return <GlassToaster side={desk ? 'bottom' : 'top'} align={desk ? 'end' : 'center'} aria-label="Thông báo nhỏ" title="Thông báo" labels={{ less: 'Thu gọn', clear: 'Xoá hết' }} />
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
