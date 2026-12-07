import { Link } from 'react-router-dom'
import { shortenHash } from '@/utils/hash'
import clsx from 'clsx'
import { CopyIconButton } from '@/components/common/CopyIconButton'

export function HashText({
  hash,
  to,
  shorten = true,
  className,
  showCopy = false,
}: {
  hash: string | null | undefined
  to?: string
  shorten?: boolean
  className?: string
  /** 是否在哈希旁显示复制按钮（移动端缩短展示时尤其有用） */
  showCopy?: boolean
}) {
  if (!hash) return <span className="text-slate-400">—</span>
  const label = shorten ? shortenHash(hash) : hash
  const inner = <span className={clsx('font-mono', className)}>{label}</span>
  const text = to ? (
    <Link to={to} className="min-w-0 truncate text-accent" title={hash}>
      {inner}
    </Link>
  ) : (
    <span className="min-w-0 truncate font-mono text-slate-800 dark:text-slate-100" title={hash}>
      {label}
    </span>
  )

  if (!showCopy) return text

  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-1">
      {text}
      <CopyIconButton text={hash} />
    </span>
  )
}
