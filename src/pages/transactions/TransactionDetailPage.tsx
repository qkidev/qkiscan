import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import clsx from 'clsx'
import {
  getTransaction,
  getTransactionInternalTxs,
  getTransactionLogs,
  getTransactionStateChanges,
  getTransactionTokenTransfers,
} from '@/api/transactions'
import { ApiError } from '@/api/client'
import { Loading } from '@/components/common/Loading'
import { ErrorState } from '@/components/common/ErrorState'
import { EmptyState } from '@/components/common/EmptyState'
import { Timestamp } from '@/components/common/Timestamp'
import { AddressLink } from '@/components/common/AddressLink'
import { Amount } from '@/components/common/Amount'
import { StatusBadge } from '@/components/common/StatusBadge'
import { PaginationControls } from '@/components/common/PaginationControls'
import { TokenTransferFlowList } from '@/components/common/TokenTransferFlow'
import { HashText } from '@/components/common/HashText'
import { keysetHasNext } from '@/utils/query'
import { useKeysetPagination } from '@/hooks/useKeysetPagination'
import { stableStringifyParams } from '@/utils/query'
import { formatWeiToGwei } from '@/utils/number'
import { FormattedJson } from '@/components/common/FormattedJson'
import type { ReactNode } from 'react'

const TABS = ['overview', 'token-transfers', 'logs', 'internal', 'state'] as const
type TabId = (typeof TABS)[number]

function isTab(s: string | null): s is TabId {
  return s !== null && (TABS as readonly string[]).includes(s)
}

export function TransactionDetailPage() {
  const { hash = '' } = useParams<{ hash: string }>()
  const { t } = useTranslation(['tx', 'common'])
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const tab: TabId = isTab(rawTab) ? rawTab : 'overview'

  const detailQuery = useQuery({
    queryKey: ['transactions', 'detail', hash],
    queryFn: () => getTransaction(hash),
    enabled: Boolean(hash),
  })

  const ttPg = useKeysetPagination()
  // 概览始终展示首页；专用 Tab 才走分页游标
  const tokenTransferCursor = tab === 'token-transfers' ? ttPg.requestCursor : null
  const tokenTransfersQuery = useQuery({
    queryKey: ['transactions', hash, 'token-transfers', stableStringifyParams(tokenTransferCursor)],
    queryFn: () => getTransactionTokenTransfers(hash, tokenTransferCursor ?? undefined),
    enabled: Boolean(hash) && (tab === 'overview' || tab === 'token-transfers'),
  })

  const logsPg = useKeysetPagination()
  const logsQuery = useQuery({
    queryKey: ['transactions', hash, 'logs', stableStringifyParams(logsPg.requestCursor)],
    queryFn: () => getTransactionLogs(hash, logsPg.requestCursor ?? undefined),
    enabled: Boolean(hash) && tab === 'logs',
  })

  const intPg = useKeysetPagination()
  const internalQuery = useQuery({
    queryKey: ['transactions', hash, 'internal', stableStringifyParams(intPg.requestCursor)],
    queryFn: () => getTransactionInternalTxs(hash, intPg.requestCursor ?? undefined),
    enabled: Boolean(hash) && tab === 'internal',
  })

  const stateQuery = useQuery({
    queryKey: ['transactions', hash, 'state-changes'],
    queryFn: () => getTransactionStateChanges(hash),
    enabled: Boolean(hash) && tab === 'state',
  })

  function setTab(next: TabId) {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('tab', next)
    setSearchParams(nextParams, { replace: true })
  }

  if (!hash) {
    return <EmptyState title={t('common:state.notFound')} />
  }

  if (detailQuery.isPending) {
    return <Loading label={t('common:state.loading')} />
  }
  if (detailQuery.isError) {
    const err = detailQuery.error
    if (err instanceof ApiError && err.status === 404) {
      return <EmptyState title={t('common:state.notFound')} />
    }
    return <ErrorState error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
  }

  const tx = detailQuery.data
  const overviewTransfers = tokenTransfersQuery.data?.items ?? []

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 标题 + 哈希：移动端缩短，避免占满首屏 */}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold sm:text-2xl">{t('tx:detailTitle')}</h1>
          <StatusBadge status={tx.status} />
        </div>
        <div className="rounded-xl border border-border bg-surface px-3 py-2.5 sm:px-4">
          <div className="text-[11px] uppercase tracking-wide text-slate-500">{t('common:table.hash')}</div>
          <div className="mt-1 sm:hidden">
            <HashText hash={tx.hash} showCopy className="text-sm" />
          </div>
          <div className="mt-1 hidden break-all font-mono text-sm text-slate-700 dark:text-slate-200 sm:block">
            <HashText hash={tx.hash} shorten={false} showCopy />
          </div>
        </div>
      </header>

      {/* Tab：横向滑动，避免换行挤占可视区 */}
      <div className="-mx-4 border-b border-border px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1.5 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              ['overview', t('tx:tabs.overview')],
              ['token-transfers', t('tx:tabs.tokenTransfers')],
              ['logs', t('tx:tabs.logs')],
              ['internal', t('tx:tabs.internal')],
              ['state', t('tx:tabs.state')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={clsx(
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap',
                tab === id ? 'bg-accent text-white' : 'bg-surface text-slate-700 shadow-sm ring-1 ring-border dark:text-slate-200',
              )}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' ? (
        <div className="space-y-4">
          {/* 首屏摘要：数额 / 方法 / 时间 / 区块 */}
          <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <div className="grid grid-cols-2 gap-4">
              <SummaryItem label={t('common:table.value')} value={<Amount wei={tx.valueWei} />} emphasize />
              <SummaryItem
                label={t('tx:method')}
                value={
                  tx.method ? (
                    <span className="inline-flex max-w-full truncate rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs">
                      {tx.method}
                    </span>
                  ) : (
                    '—'
                  )
                }
              />
              <SummaryItem
                label={t('common:table.time')}
                value={
                  <span className="text-sm">
                    <Timestamp iso={tx.timestampIso} format="absolute" />
                  </span>
                }
              />
              <SummaryItem
                label={t('common:table.block')}
                value={
                  tx.blockNumber ? (
                    <Link className="font-mono text-sm text-accent" to={`/blocks/${tx.blockNumber}`}>
                      {tx.blockNumber}
                    </Link>
                  ) : (
                    '—'
                  )
                }
              />
            </div>
          </section>

          {/* 发送 / 接收：纵向流向，移动端一眼看清 */}
          <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <div className="space-y-3">
              <PartyRow label={t('common:table.from')} address={tx.from} name={tx.fromName} />
              <div className="flex items-center gap-3 pl-1 text-slate-400" aria-hidden>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-muted text-sm">↓</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <PartyRow label={t('common:table.to')} address={tx.to} name={tx.toName} />
            </div>
          </section>

          {/* 代币转账 */}
          <section className="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <h2 className="text-xs font-medium uppercase tracking-wide text-slate-500">{t('tx:tokenTransfer.title')}</h2>
            <div className="mt-3">
              {tokenTransfersQuery.isPending ? (
                <Loading label={t('common:state.loading')} />
              ) : tokenTransfersQuery.isError ? (
                <ErrorState error={tokenTransfersQuery.error} onRetry={() => void tokenTransfersQuery.refetch()} />
              ) : overviewTransfers.length === 0 ? (
                <span className="text-sm text-slate-400">—</span>
              ) : (
                <TokenTransferFlowList items={overviewTransfers} />
              )}
            </div>
          </section>

          {/* Gas / 费用等次要字段 */}
          <dl className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
            <DetailRow label={t('tx:nonce')} value={tx.nonce ?? '—'} />
            <DetailRow label={t('tx:gasPrice')} value={formatWeiToGwei(tx.gasPrice)} />
            <DetailRow label={t('tx:gasUsed')} value={tx.gasUsed ?? '—'} />
            <DetailRow label={t('tx:gasLimit')} value={tx.gasLimit ?? '—'} />
            <DetailRow label={t('tx:maxFee')} value={formatWeiToGwei(tx.maxFeePerGas)} />
            <DetailRow label={t('tx:maxPrio')} value={formatWeiToGwei(tx.maxPriorityFeePerGas)} />
            <DetailRow label={t('common:table.fee')} value={tx.fee ?? '—'} last={!tx.input} />
            {tx.input ? (
              <div className="border-t border-border px-4 py-3">
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium uppercase tracking-wide text-slate-500 [&::-webkit-details-marker]:hidden">
                    <span>{t('tx:input')}</span>
                    <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] normal-case tracking-normal text-slate-600 group-open:hidden dark:text-slate-300">
                      {t('tx:inputShow')}
                    </span>
                    <span className="hidden rounded-md bg-surface-muted px-2 py-0.5 text-[11px] normal-case tracking-normal text-slate-600 group-open:inline dark:text-slate-300">
                      {t('tx:inputHide')}
                    </span>
                  </summary>
                  <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-surface-muted p-3 text-xs whitespace-pre-wrap break-all">
                    {tx.input}
                  </pre>
                </details>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}

      {tab === 'token-transfers' ? (
        <TabList
          loading={tokenTransfersQuery.isPending}
          error={tokenTransfersQuery.isError ? tokenTransfersQuery.error : null}
          empty={!tokenTransfersQuery.isPending && tokenTransfersQuery.isSuccess && tokenTransfersQuery.data.items.length === 0}
          onRetry={() => void tokenTransfersQuery.refetch()}
        >
          {tokenTransfersQuery.isSuccess ? (
            <>
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <TokenTransferFlowList items={tokenTransfersQuery.data.items} />
              </div>
              <PaginationControls
                hasPrev={ttPg.canGoPrev}
                hasNext={keysetHasNext(tokenTransfersQuery.data.nextPageParams)}
                onPrev={ttPg.goPrev}
                onNext={() => ttPg.goNext(tokenTransfersQuery.data.nextPageParams)}
              />
            </>
          ) : null}
        </TabList>
      ) : null}

      {tab === 'logs' ? (
        <TabList
          loading={logsQuery.isPending}
          error={logsQuery.isError ? logsQuery.error : null}
          empty={!logsQuery.isPending && logsQuery.isSuccess && logsQuery.data.items.length === 0}
          onRetry={() => void logsQuery.refetch()}
        >
          {logsQuery.isSuccess ? (
            <>
              <div className="space-y-2">
                {logsQuery.data.items.map((log, i) => (
                  <div key={i} className="rounded-xl border border-border bg-surface p-3 text-xs font-mono shadow-sm">
                    <div className="text-slate-500">#{log.index ?? i}</div>
                    <div className="mt-1 break-all">
                      <AddressLink address={log.address} />
                    </div>
                    <div className="mt-1 break-all text-slate-600 dark:text-slate-300">{log.data ?? ''}</div>
                  </div>
                ))}
              </div>
              <PaginationControls
                hasPrev={logsPg.canGoPrev}
                hasNext={keysetHasNext(logsQuery.data.nextPageParams)}
                onPrev={logsPg.goPrev}
                onNext={() => logsPg.goNext(logsQuery.data.nextPageParams)}
              />
            </>
          ) : null}
        </TabList>
      ) : null}

      {tab === 'internal' ? (
        <TabList
          loading={internalQuery.isPending}
          error={internalQuery.isError ? internalQuery.error : null}
          empty={!internalQuery.isPending && internalQuery.isSuccess && internalQuery.data.items.length === 0}
          onRetry={() => void internalQuery.refetch()}
        >
          {internalQuery.isSuccess ? (
            <>
              <div className="space-y-3 md:hidden">
                {internalQuery.data.items.map((row, i) => (
                  <div key={i} className="rounded-xl border border-border bg-surface p-3.5 text-sm shadow-sm">
                    <div className="text-xs text-slate-500">{row.type ?? '—'}</div>
                    <div className="mt-2 space-y-1.5 rounded-lg bg-surface-muted/70 px-3 py-2.5 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-8 shrink-0 text-slate-500">{t('common:table.from')}</span>
                        <AddressLink address={row.from} label={row.fromName} className="text-xs" />
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="w-8 shrink-0 text-slate-500">{t('common:table.to')}</span>
                        <AddressLink address={row.to} label={row.toName} className="text-xs" />
                      </div>
                    </div>
                    <div className="mt-2 font-mono text-xs">{row.value ?? '—'}</div>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface md:block">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-border bg-surface-muted text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">{t('common:table.from')}</th>
                      <th className="px-3 py-2">{t('common:table.to')}</th>
                      <th className="px-3 py-2">{t('common:table.value')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {internalQuery.data.items.map((row, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="px-3 py-2">{row.type ?? '—'}</td>
                        <td className="px-3 py-2">
                          <AddressLink address={row.from} label={row.fromName} />
                        </td>
                        <td className="px-3 py-2">
                          <AddressLink address={row.to} label={row.toName} />
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{row.value ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationControls
                hasPrev={intPg.canGoPrev}
                hasNext={keysetHasNext(internalQuery.data.nextPageParams)}
                onPrev={intPg.goPrev}
                onNext={() => intPg.goNext(internalQuery.data.nextPageParams)}
              />
            </>
          ) : null}
        </TabList>
      ) : null}

      {tab === 'state' ? (
        stateQuery.isPending ? (
          <Loading label={t('common:state.loading')} />
        ) : stateQuery.isError ? (
          <ErrorState error={stateQuery.error} onRetry={() => void stateQuery.refetch()} />
        ) : stateQuery.data == null ||
          (typeof stateQuery.data === 'object' &&
            Object.keys(stateQuery.data as object).length === 0) ? (
          <EmptyState title={t('common:state.empty')} />
        ) : (
          <FormattedJson data={stateQuery.data} />
        )
      ) : null}
    </div>
  )
}

function SummaryItem({
  label,
  value,
  emphasize = false,
}: {
  label: string
  value: ReactNode
  emphasize?: boolean
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div
        className={clsx(
          'mt-1 min-w-0 break-words text-slate-900 dark:text-slate-100',
          emphasize ? 'text-base font-semibold sm:text-lg' : 'text-sm',
        )}
      >
        {value}
      </div>
    </div>
  )
}

function PartyRow({
  label,
  address,
  name,
}: {
  label: string
  address: string | null
  name: string | null
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 min-w-0">
        {/* 移动端缩短地址；桌面展示完整地址 */}
        <span className="sm:hidden">
          <AddressLink address={address} label={name} />
        </span>
        <span className="hidden sm:inline">
          <AddressLink address={address} label={name} shorten={false} />
        </span>
      </div>
    </div>
  )
}

function DetailRow({ label, value, last = false }: { label: string; value: ReactNode; last?: boolean }) {
  return (
    <div
      className={clsx(
        'flex items-start justify-between gap-4 px-4 py-3 text-sm',
        !last && 'border-b border-border',
      )}
    >
      <dt className="shrink-0 text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right break-all text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  )
}

function TabList({
  loading,
  error,
  empty,
  onRetry,
  children,
}: {
  loading: boolean
  error: unknown | null
  empty: boolean
  onRetry: () => void
  children: ReactNode
}) {
  const { t } = useTranslation('common')
  if (loading) return <Loading label={t('state.loading')} />
  if (error) return <ErrorState error={error} onRetry={onRetry} />
  if (empty) return <EmptyState title={t('state.empty')} />
  return <>{children}</>
}
