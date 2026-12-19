// Nút phẳng cho lớp nội dung (19/12/2026, theo hướng dẫn Liquid Glass của Apple: "Don't use Liquid Glass in the content layer",
// "use Liquid Glass effects sparingly"). Kính thật (lớp WebGL) chỉ còn ở thanh trên, thanh tab, nút Lô mới, Chuyển tiếp, menu và
// thông báo nổi; các nút nằm trong bảng (dải Hôm nay, Lọc, Việc của tôi, nút + đầu cột, nhóm Nhắc tôi · Báo khách · Gấp) dùng
// nút này: nền trắng trong mờ, viền mảnh, cùng cỡ với nút kính để hàng không xê dịch.
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'

type Size = 'sm' | 'md'
const sizes: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5',
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
}
const ring = 'shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.09),0_1px_2px_rgba(16,24,40,0.05)]'
const base = `sjg-flat inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap select-none outline-none ${ring} transition-[transform,box-shadow,background-color] duration-150 ease-out hover:shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.14),0_2px_6px_rgba(16,24,40,0.08)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:shrink-0`

type FlatButtonProps = {
  size?: Size
  icon?: ReactNode
  iconPosition?: 'start' | 'end'
  children?: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>

export function flatClass(size: Size = 'sm', className = '') {
  const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-full'
  const tone = /(^|\s)!?bg-/.test(className) ? '' : 'bg-white/75 text-neutral-800'
  return `${base} ${corners} ${sizes[size]} ${tone} ${className}`
}

export function FlatButton({ size = 'sm', icon, iconPosition = 'end', className = '', type = 'button', children, ...rest }: FlatButtonProps) {
  return (
    <button type={type} className={flatClass(size, className)} {...rest}>
      {icon && iconPosition === 'start' && icon}
      {children}
      {icon && iconPosition === 'end' && icon}
    </button>
  )
}

// Nhóm nút liền một khối (thay GlassButtonGroup cỡ sm trong lớp nội dung).
export function FlatGroup({ children, className = '', ...rest }: { children?: ReactNode; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="group" className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/75 p-0.5 font-semibold whitespace-nowrap select-none ${ring} ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function FlatGroupItem({ className = '', type = 'button', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={`inline-flex h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[13px] text-neutral-800 outline-none transition-colors duration-150 hover:bg-black/[0.05] active:bg-black/[0.09] focus-visible:ring-2 focus-visible:ring-[#3291FF] [&_svg]:size-3.5 [&_svg]:shrink-0 ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
