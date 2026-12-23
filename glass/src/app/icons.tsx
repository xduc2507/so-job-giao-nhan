// TỆP SINH TỰ ĐỘNG từ tools/icon-sinh.py, đừng sửa tay. Cùng bộ hình với svi() của app; cỡ do linh kiện kính đặt. Tên có đuôi Fill là bản đặc cho tab đang chọn.
const P: Record<string, string> = {
  search: `<circle cx="10.75" cy="10.75" r="6.75"/><path d="m20.5 20.5-4.9-4.9"/>`,
  bell: `<path d="M12 3a6 6 0 0 0-6 6v3.1c0 .9-.3 1.8-.9 2.5l-.8 1a1.2 1.2 0 0 0 .9 1.9h13.6a1.2 1.2 0 0 0 .9-1.9l-.8-1a4 4 0 0 1-.9-2.5V9a6 6 0 0 0-6-6z"/><path d="M10 20.7a2.3 2.3 0 0 0 4 0"/>`,
  gear: `<path d="M9.60 5.21L10.31 2.55A9.6 9.6 0 0 1 13.69 2.55L14.40 5.21A7.2 7.2 0 0 1 16.68 6.53L19.34 5.81A9.6 9.6 0 0 1 21.03 8.74L19.08 10.69A7.2 7.2 0 0 1 19.08 13.31L21.03 15.26A9.6 9.6 0 0 1 19.34 18.19L16.68 17.47A7.2 7.2 0 0 1 14.40 18.79L13.69 21.45A9.6 9.6 0 0 1 10.31 21.45L9.60 18.79A7.2 7.2 0 0 1 7.32 17.47L4.66 18.19A9.6 9.6 0 0 1 2.97 15.26L4.92 13.31A7.2 7.2 0 0 1 4.92 10.69L2.97 8.74A9.6 9.6 0 0 1 4.66 5.81L7.32 6.53A7.2 7.2 0 0 1 9.60 5.21z"/><circle cx="12" cy="12" r="2.9"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  team: `<path d="M5.5 21V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v15M3 21h18"/><path d="M10.2 21v-2.7a1.8 1.8 0 0 1 3.6 0V21"/><circle cx="9.7" cy="7.9" r="1.25" fill="currentColor" stroke="none"/><circle cx="14.3" cy="7.9" r="1.25" fill="currentColor" stroke="none"/><circle cx="9.7" cy="12.2" r="1.25" fill="currentColor" stroke="none"/><circle cx="14.3" cy="12.2" r="1.25" fill="currentColor" stroke="none"/>`,
  lock: `<rect x="4.5" y="10.5" width="15" height="10.5" rx="3.5"/><path d="M8 10.5V7.3a4 4 0 0 1 8 0v3.2"/>`,
  chat: `<path d="M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-.9 0-1.8-.1-2.6-.3l-4 1.9c-.6.3-1.2-.2-1.1-.8l.5-3A7 7 0 0 1 3 11.5C3 7.3 7 4 12 4z"/>`,
  board: `<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M8.2 8v8M12 8v4.5M15.8 8v6.2"/>`,
  note: `<path d="M13.5 20.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5h10A3.5 3.5 0 0 1 20.5 7v6.5z"/><path d="M20.5 13.5H16a2.5 2.5 0 0 0-2.5 2.5v4.5"/><path d="M8 8.5h8M8 12.5h3"/>`,
  mail: `<rect x="3" y="5" width="18" height="14" rx="3.5"/><path d="m3.8 7.5 6.5 4.9a2.8 2.8 0 0 0 3.4 0l6.5-4.9"/>`,
  chart: `<path d="M5.5 20v-5M12 20V4M18.5 20V9.5"/>`,
  table: `<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M3.5 9.2h17M3.5 14.8h17M10 9.2v11"/>`,
  list: `<path d="M9 6.5h11.5M9 12h11.5M9 17.5h11.5"/><circle cx="4.3" cy="6.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="4.3" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="4.3" cy="17.5" r="1.4" fill="currentColor" stroke="none"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2.5v1.7M12 19.8v1.7M2.5 12h1.7M19.8 12h1.7M5.3 5.3l1.2 1.2M17.5 17.5l1.2 1.2M5.3 18.7l1.2-1.2M17.5 6.5l1.2-1.2"/>`,
  filter: `<path d="M4 7h16M7 12h10M10 17h4"/>`,
  user: `<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.7 3.7-6 7.5-6s6.9 2.3 7.5 6"/>`,
  alarm: `<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.6 1.6"/><path d="M5.8 3.3 2.8 6M18.2 3.3l3 2.7"/>`,
  send: `<path d="M20.7 3.3 3.9 9.2a.9.9 0 0 0-.1 1.7l6.5 2.8 2.8 6.5a.9.9 0 0 0 1.7-.1z"/><path d="M10.3 13.7 20.7 3.3"/>`,
  zap: `<path d="M13 2.9 4.9 13a.8.8 0 0 0 .6 1.3H11l-.9 6c-.1.8.9 1.2 1.4.6L19.4 11a.8.8 0 0 0-.6-1.3h-5.5l.9-6.2c.1-.8-.7-1.2-1.2-.6z"/>`,
  cloud: `<path d="M7.2 18.8a4.6 4.6 0 0 1-.8-9.1 6 6 0 0 1 11.5 1.2 4 4 0 0 1-.4 7.9z"/>`,
  chatFill: `<path d="M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-.9 0-1.8-.1-2.6-.3l-4 1.9c-.6.3-1.2-.2-1.1-.8l.5-3A7 7 0 0 1 3 11.5C3 7.3 7 4 12 4z" fill="currentColor" stroke="none" fill-rule="evenodd"/><path d="M12 4c5 0 9 3.3 9 7.5S17 19 12 19c-.9 0-1.8-.1-2.6-.3l-4 1.9c-.6.3-1.2-.2-1.1-.8l.5-3A7 7 0 0 1 3 11.5C3 7.3 7 4 12 4z"/>`,
  boardFill: `<path d="M8.5 2.5h7a6 6 0 0 1 6 6v7a6 6 0 0 1-6 6h-7a6 6 0 0 1-6-6v-7a6 6 0 0 1 6-6zM7.299999999999999 8V16a0.9 0.9 0 0 0 1.8 0V8a0.9 0.9 0 0 0-1.8 0zM11.1 8V12.5a0.9 0.9 0 0 0 1.8 0V8a0.9 0.9 0 0 0-1.8 0zM14.9 8V14.2a0.9 0.9 0 0 0 1.8 0V8a0.9 0.9 0 0 0-1.8 0z" fill="currentColor" stroke="none" fill-rule="evenodd"/>`,
  noteFill: `<path d="M12.7 21.5H7A4.5 4.5 0 0 1 2.5 17V7A4.5 4.5 0 0 1 7 2.5h10A4.5 4.5 0 0 1 21.5 7v5.7H16a3.3 3.3 0 0 0-3.3 3.3zM8 7.4H16a0.9 0.9 0 0 1 0 1.8H8a0.9 0.9 0 0 1 0-1.8zM8 11.4H10.6a0.9 0.9 0 0 1 0 1.8H8a0.9 0.9 0 0 1 0-1.8z" fill="currentColor" stroke="none" fill-rule="evenodd"/><path d="M14.5 21.2V16a1.5 1.5 0 0 1 1.5-1.5h5.2a2 2 0 0 1-.4.6l-5.7 5.7a2 2 0 0 1-.6.4z" fill="currentColor" stroke="none" fill-rule="evenodd"/>`,
  mailFill: `<path d="M2.6 6.9A4.5 4.5 0 0 1 6.5 4h11a4.5 4.5 0 0 1 3.9 2.9l-7.9 5.3a2.7 2.7 0 0 1-3 0z" fill="currentColor" stroke="none" fill-rule="evenodd"/><path d="M2 8.9V15.5A4.5 4.5 0 0 0 6.5 20h11a4.5 4.5 0 0 0 4.5-4.5V8.9l-7.5 5a4.5 4.5 0 0 1-5 0z" fill="currentColor" stroke="none" fill-rule="evenodd"/>`,
}
export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[name] ?? '' }} />
  )
}
