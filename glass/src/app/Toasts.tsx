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

// có hộp thoại (.modal) nào đang mở không: hộp thêm/bớt thẳng vào body, hoặc bật/tắt thuộc tính hidden
function useModalOpen() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const read = () => setOn(!!document.querySelector('body > .modal:not([hidden])'))
    const a = new MutationObserver(read), b = new MutationObserver(read)
    a.observe(document.body, { childList: true })
    b.observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true })
    read()
    return () => { a.disconnect(); b.disconnect() }
  }, [])
  return on
}

// Chat chung: ô nhập đang cao bao nhiêu (74h-chat-chung.js ghi vào <html data-tmh>)
function useComposer() {
  const [h, setH] = useState(0)
  useEffect(() => {
    const read = () => setH(Number(document.documentElement.dataset.tmh) || 0)
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tmh'] })
    read()
    return () => mo.disconnect()
  }, [])
  return h
}

// điện thoại: menu ☰ ở thanh tab đang mở cao bao nhiêu (Phone.tsx bật lớp sjg-menu trên body); đóng thì 0.
// Thông báo nằm ở lớp trên cùng của trình duyệt (popover) nên z-index không đưa menu lên trên nó được, phải nhấc thông báo lên
function useMenuHeight() {
  const on = useBodyClass('sjg-menu'), [h, setH] = useState(0)
  useEffect(() => {
    if (!on) { setH(0); return }
    const id = requestAnimationFrame(() => setH(document.querySelector<HTMLElement>('#sjg-bar [role="menu"]')?.offsetHeight ?? 0))
    return () => cancelAnimationFrame(id)
  }, [on])
  return h
}

export function Toasts() {
  // máy tính: góc dưới phải; đang mở phiếu lô thì đứng trên thanh nút Sang… / chat / đính kèm (mép trên cách đáy 76),
  // ở Chat chung thì trên ô nhập, để không che nút bấm (01/01/2027). Điện thoại: ở đáy, ngay trên thanh tab (cao 68) hoặc trên thanh nút của phiếu lô (cao 110),
  // để không che nút tìm, chuông, + ở đầu trang (19/12)
  const desk = useMedia('(min-width:1024px)')
  const detail = useBodyClass('has-detail')
  // 23/12/2026: điện thoại đang ở Chat chung thì đứng trên ô nhập, để thấy chữ vừa được trả lại khi gửi lỗi
  const chat = useBodyClass('view-team'), composer = useComposer()
  // điện thoại đang mở hộp thoại (Tạo job…): thông báo lên mép trên, không đè nút Huỷ bỏ / Tạo job ở đáy hộp (19/12)
  const modal = useModalOpen()
  const top = !desk && modal, menuH = useMenuHeight()
  // 21/12/2026 (chấm bằng UI Design Review): mở hộp thoại trên điện thoại thì cất các thông báo cũ đang hiện,
  // để chúng không đè lên đầu hộp; thông báo mới phát sinh trong lúc dùng hộp vẫn hiện như thường
  useEffect(() => { if (top) glassToast.dismiss() }, [top])
  return <GlassToaster side={top ? 'top' : 'bottom'} align={desk ? 'end' : 'center'} offset={desk ? (detail ? 88 : chat ? 36 + composer : 16) : top ? 12 : Math.max(detail ? 120 : chat ? 90 + composer : 78, menuH && 80 + menuH)} aria-label="Thông báo nhỏ" title="Thông báo" labels={{ less: 'Thu gọn', clear: 'Xoá hết' }} />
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
