// Sổ Job × Liquid Glass (17/12/2026): thay giao diện tận gốc theo hướng dẫn liquidglass.onemorethink.dev.
// Đợt 1: thanh trên (máy tính) và thông báo nhỏ. Các màn khác lần lượt chuyển sang ở các đợt sau.
import './glass.css'
import { COHESION } from '@/components/liquid-glass/engine'
// Nút kính đứng sát nhau (dưới 6px) mặc định chảy dính vào nhau như giọt nước: ở app dày nút như Sổ Job nó làm loang mảng trắng
// vào nút màu (Chuyển tiếp cạnh Nhắc tôi / Báo khách). Tắt cho toàn trang; không sửa bộ máy kính.
COHESION.on = false
import { createRoot } from 'react-dom/client'
import { HeadActions, HeadTabs } from './app/Header'
import { PhoneActions, PhoneBar } from './app/Phone'
import { legacyToast, Toasts } from './app/Toasts'
import { useMedia } from './app/legacy'
import { startSlots } from './app/slots'
import { startUpgrade } from './app/upgrade'
import './app/Board'
import './app/Detail'

declare global { interface Window { toast?: unknown; SJGlass?: unknown } }

function Desk({ children }: { children: React.ReactNode }) {
  return useMedia('(min-width:1024px)') ? <>{children}</> : null
}

function Phone({ children }: { children: React.ReactNode }) {
  return useMedia('(min-width:1024px)') ? null : <>{children}</>
}

function slot(id: string, place: (el: HTMLElement) => void) {
  let el = document.getElementById(id)
  if (!el) { el = document.createElement('div'); el.id = id; el.className = 'sjg-root'; place(el) }
  return el
}

function boot() {
  // Giao diện ePort / Bãi container (Cài đặt → Giao diện): không dựng kính, để nguyên nút cũ
  const h = document.documentElement.classList
  if (h.contains('th-eport') || h.contains('th-bai')) return
  const hd = document.querySelector<HTMLElement>('header.top')
  if (!hd) return
  document.documentElement.classList.add('sjg')
  const brand = hd.querySelector('.brand')
  const left = slot('sjg-tabs', (el) => brand ? brand.after(el) : hd.prepend(el))
  const right = slot('sjg-acts', (el) => hd.append(el))
  createRoot(left).render(<Desk><HeadTabs /></Desk>)
  createRoot(right).render(<><Desk><HeadActions /></Desk><Phone><PhoneActions /></Phone></>)
  const bar = slot('sjg-bar', (el) => document.body.append(el))
  createRoot(bar).render(<Phone><PhoneBar /></Phone>)
  const t = slot('sjg-toasts', (el) => document.body.append(el))
  createRoot(t).render(<Toasts />)
  window.toast = legacyToast
  startSlots()
  startUpgrade()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
else boot()
