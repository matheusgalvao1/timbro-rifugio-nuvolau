import { useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { decimalHours, formatDuration, type ReportDetailRow } from '@nuvolau/shared'
import { useReportDetail, useReportSummary, useUsers } from '../api/hooks'
import { downloadXlsx, employeeFilename, employeeSheet } from '../lib/exportSheet'
import { formatDateLabelFull } from '../lib/dateUtils'
import { useDateRange } from '../lib/useDateRange'
import { useT } from '../i18n/i18n'
import { EntriesList, workMinutes } from '../components/EntriesList'
import { RangePicker } from '../components/RangePicker'
import { Badge, Button, Card, ErrorNote, Spinner } from '../components/ui'
import { ChevronLeftIcon, DownloadIcon } from '../components/icons'

interface BackState {
  backTo?: string
}

/**
 * One employee's hours for a period, read-only. Reached by clicking a name in
 * the totals panel (which carries the period along) or the calendar button in
 * the employees list. The export here covers exactly this employee and period.
 */
export function OwnerEmployeePage() {
  const { t, lang } = useT()
  const { userId = '' } = useParams()
  const location = useLocation()
  const [range, setRange] = useDateRange()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<unknown>(null)

  const usersQuery = useUsers()
  const user = usersQuery.data?.users.find((candidate) => candidate.id === userId)
  const summary = useReportSummary({ ...range, users: [userId] }, !!userId)
  const detail = useReportDetail({ ...range, users: [userId] }, !!userId)
  const rows = detail.data?.rows ?? []
  const total = summary.data?.summary[0]

  const days = useMemo(() => {
    const byDate = new Map<string, ReportDetailRow[]>()
    for (const row of rows) {
      const list = byDate.get(row.workDate)
      if (list) list.push(row)
      else byDate.set(row.workDate, [row])
    }
    return [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [rows])

  const backTo = (location.state as BackState | null)?.backTo ?? '/admin'
  const backLabel = backTo.startsWith('/admin/employees') ? t.owner.employeesTab : t.owner.totalsTitle

  const exportEmployee = async () => {
    if (!user) return
    setExporting(true)
    setExportError(null)
    try {
      await downloadXlsx(employeeFilename(user.username, range), [employeeSheet(user, rows, range)])
    } catch (error) {
      setExportError(error)
    } finally {
      setExporting(false)
    }
  }

  if (usersQuery.isPending) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner className="size-7 text-stone-300" />
      </div>
    )
  }
  if (usersQuery.error) {
    return <ErrorNote error={usersQuery.error} />
  }

  const backLink = (
    <Link
      to={backTo}
      className="inline-flex items-center gap-1 text-sm font-medium text-stone-500 transition hover:text-stone-800"
    >
      <ChevronLeftIcon className="size-4" />
      {backLabel}
    </Link>
  )

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        {backLink}
        <Card>
          <p className="py-6 text-center text-sm text-stone-400">{t.owner.employeeNotFound}</p>
        </Card>
      </div>
    )
  }

  const minutes = total?.totalMinutes ?? 0

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {backLink}

      <Card className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">
            {user.displayName}
            {!user.isActive && <Badge tone="muted">{t.owner.inactive}</Badge>}
          </h1>
          <p className="truncate font-mono text-xs text-stone-400">{user.username}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="ml-auto"
          busy={exporting}
          disabled={detail.isPending}
          onClick={exportEmployee}
        >
          <DownloadIcon className="size-4" />
          {t.owner.export}
        </Button>
      </Card>

      <Card className="space-y-4">
        <RangePicker range={range} onChange={setRange} />

        <div className="grid grid-cols-3 gap-2">
          <Stat label={t.owner.colDays} value={String(total?.dayCount ?? 0)} />
          <Stat label={t.owner.colHours} value={formatDuration(minutes)} />
          <Stat label={t.owner.colDecimalHours} value={decimalHours(minutes).toFixed(2)} />
        </div>

        {detail.isPending ? (
          <div className="grid place-items-center py-6">
            <Spinner className="size-6 text-stone-300" />
          </div>
        ) : days.length === 0 ? (
          <p className="py-4 text-center text-sm text-stone-400">{t.owner.noEntriesPeriod}</p>
        ) : (
          <div className="space-y-4">
            {days.map(([date, dayRows]) => (
              <section key={date}>
                <div className="flex items-baseline justify-between gap-2 border-b border-stone-100 pb-1">
                  <h2 className="text-sm font-semibold capitalize text-stone-700">
                    {formatDateLabelFull(date, lang)}
                  </h2>
                  <span className="font-mono text-sm font-semibold tabular-nums text-stone-700">
                    {formatDuration(workMinutes(dayRows))}
                  </span>
                </div>
                <EntriesList rows={dayRows} />
              </section>
            ))}
          </div>
        )}
        <ErrorNote error={summary.error ?? detail.error ?? exportError} />
      </Card>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stone-50 px-3 py-2">
      <p className="text-[11px] uppercase tracking-wide text-stone-400">{label}</p>
      <p className="font-mono text-base font-semibold tabular-nums text-stone-800">{value}</p>
    </div>
  )
}
