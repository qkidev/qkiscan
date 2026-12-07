import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { ExplorerTransactionListItemVM } from '@/api/view-models'
import { getNativeSymbol } from '@/config/nativeToken'
import { AddressLink } from '@/components/common/AddressLink'
import { Amount } from '@/components/common/Amount'
import { HashText } from '@/components/common/HashText'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Timestamp } from '@/components/common/Timestamp'

/** 移动端单笔交易卡片：首屏即可看清状态、流向与数额 */
export function TxListCard({
  tx,
  showBlock = false,
  showFee = true,
  timestampFormat,
}: {
  tx: ExplorerTransactionListItemVM
  showBlock?: boolean
  showFee?: boolean
  timestampFormat?: 'relative' | 'absolute'
}) {
  const { t } = useTranslation('common')
  const nativeSymbol = getNativeSymbol()

  return (
    <article className="rounded-xl border border-border bg-surface p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <HashText hash={tx.hash} to={`/tx/${tx.hash}`} showCopy />
          {showBlock && tx.blockNumber ? (
            <div className="mt-1 text-xs text-slate-500">
              {t('table.block')}{' '}
              <Link className="font-mono text-accent" to={`/blocks/${tx.blockNumber}`}>
                {tx.blockNumber}
              </Link>
            </div>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          <StatusBadge status={tx.status} />
          <div className="mt-1 whitespace-nowrap text-xs text-slate-500">
            <Timestamp iso={tx.timestampIso} format={timestampFormat} />
          </div>
        </div>
      </div>

      {tx.method ? (
        <div className="mt-2.5">
          <span className="inline-flex max-w-full truncate rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs text-slate-700 dark:text-slate-200">
            {tx.method}
          </span>
        </div>
      ) : null}

      <div className="mt-3 space-y-1.5 rounded-lg bg-surface-muted/70 px-3 py-2.5 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="w-8 shrink-0 text-slate-500">{t('table.from')}</span>
          <AddressLink address={tx.from} label={tx.fromName} className="text-xs" />
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="w-8 shrink-0 text-slate-500">{t('table.to')}</span>
          <AddressLink address={tx.to} label={tx.toName} className="text-xs" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-slate-500">{t('table.value')}</div>
          <div className="mt-0.5 text-sm font-medium">
            <Amount wei={tx.valueWei} />
          </div>
        </div>
        {showFee ? (
          <div className="text-right text-xs text-slate-500">
            <span className="mr-1">{t('table.fee')}</span>
            <span className="font-mono text-slate-700 dark:text-slate-200">
              {tx.fee ? `${tx.fee}${nativeSymbol ? ` ${nativeSymbol}` : ''}` : '—'}
            </span>
          </div>
        ) : null}
      </div>
    </article>
  )
}
