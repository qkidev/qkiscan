import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ExplorerTokenTransferVM } from '@/api/view-models'
import { AddressLink } from '@/components/common/AddressLink'

/** 官方风格：from → to for 数额 代币 */
export function TokenTransferFlowList({
  items,
  className,
}: {
  items: ExplorerTokenTransferVM[]
  className?: string
}) {
  const { t } = useTranslation('tx')

  if (items.length === 0) return null

  return (
    <ul className={className ?? 'space-y-3'}>
      {items.map((row, i) => (
        <li
          key={`${row.transactionHash ?? 'tt'}-${row.from ?? ''}-${row.to ?? ''}-${row.tokenAddress ?? ''}-${i}`}
          className="rounded-lg bg-surface-muted/60 px-3 py-2.5 text-sm"
        >
          {/* 移动端纵向排列，避免一行挤爆可视区 */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1.5 sm:gap-y-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <AddressLink address={row.from} label={row.fromName} className="text-xs sm:text-sm" />
              <span className="shrink-0 text-slate-400" aria-hidden>
                →
              </span>
              <AddressLink address={row.to} label={row.toName} className="text-xs sm:text-sm" />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="text-slate-500">{t('tokenTransfer.for')}</span>
              <TokenTransferAmount row={row} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function TokenTransferAmount({ row }: { row: ExplorerTokenTransferVM }) {
  const amount = row.amountRaw ?? '—'
  const symbol = row.tokenSymbol ?? (row.tokenAddress ? row.tokenAddress : null)

  if (!symbol) {
    return <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{amount}</span>
  }

  if (!row.tokenAddress) {
    return (
      <span className="tabular-nums">
        <span className="font-semibold text-slate-900 dark:text-slate-100">{amount}</span>{' '}
        <span className="text-accent">{symbol}</span>
      </span>
    )
  }

  return (
    <span className="tabular-nums">
      <span className="font-semibold text-slate-900 dark:text-slate-100">{amount}</span>{' '}
      <Link className="text-accent hover:underline" to={`/token/${row.tokenAddress}`}>
        {symbol}
      </Link>
    </span>
  )
}
