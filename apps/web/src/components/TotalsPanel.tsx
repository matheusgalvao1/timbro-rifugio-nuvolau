import { useState } from 'react'
import { Link } from 'react-router'
import { formatDuration } from '@nuvolau/shared'
import { fetchReportDetail, useReportSummary } from '../api/hooks'
import { downloadXlsx, totalsFilename, totalsSheet } from '../lib/exportSheet'
import { rangeQuery, useDateRange } from '../lib/useDateRange'
import { useT } from '../i18n/i18n'
import { RangePicker } from './RangePicker'
import { Badge, Button, Card, ErrorNote, Spinner } from './ui'
import { DownloadIcon } from './icons'

/**
 * Totals under the timesheet grid: the owner picks any period (a payroll
 * period's edges are whatever she says) and sees each employee's worked
 * hours. The period lives in the URL, so it carries into an employee's sheet
 * when she clicks a name, and comes back with her when she returns.
 */
export function TotalsPanel() {
  const { t } = useT()
  const [range, setRange] = useDateRange()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<unknown>(null)

  const summary = useReportSummary(range)
  const rows = summary.data?.summary ?? []

  const exportTotals = async () => {
    setExporting(true)
    setExportError(null)
    try {
      // The summary alone cannot say whether a timer is still open, and a file
      // whose detail would not add up to its total is worse than no file.
      const detail = await fetchReportDetail({
        ...range,
        users: rows.map((row) => row.userId),
      })
      const running = detail.rows.filter((row) => !row.endTime).length
      await downloadXlsx(totalsFilename(range), [totalsSheet(rows, range, running)])
    } catch (error) {
      setExportError(error)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-700">{t.owner.totalsTitle}</h2>
        <Button
          variant="secondary"
          size="sm"
          busy={exporting}
          disabled={rows.length === 0}
          onClick={exportTotals}
        >
          <DownloadIcon className="size-4" />
          {t.owner.export}
        </Button>
      </div>

      <RangePicker range={range} onChange={setRange} />

      {summary.isPending ? (
        <div className="grid place-items-center py-6">
          <Spinner className="size-6 text-stone-300" />
        </div>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-stone-400">{t.owner.emptySummary}</p>
      ) : (
        <div className="overflow-hidden rounded-xl ring-1 ring-stone-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-stone-50 text-left text-[11px] uppercase tracking-wide text-stone-400">
                <th className="px-3 py-2 font-medium">{t.owner.colName}</th>
                <th className="px-2 py-2 text-right font-medium">{t.owner.colDays}</th>
                <th className="px-3 py-2 text-right font-medium">{t.owner.colHours}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((row) => (
                <tr key={row.userId}>
                  <td className="max-w-[10rem] truncate px-3 py-2">
                    <Link
                      to={`/admin/employees/${row.userId}${rangeQuery(range)}`}
                      state={{ backTo: `/admin${rangeQuery(range)}` }}
                      className="font-medium text-stone-800 underline-offset-2 hover:text-brand-700 hover:underline"
                    >
                      {row.displayName}
                    </Link>
                    {!row.isActive && <Badge tone="muted">{t.owner.inactive}</Badge>}
                  </td>
                  <td className="px-2 py-2 text-right font-mono text-xs tabular-nums">{row.dayCount}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                    {formatDuration(row.totalMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ErrorNote error={summary.error ?? exportError} />
    </Card>
  )
}
