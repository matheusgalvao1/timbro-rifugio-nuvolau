import { formatDuration, type ReportDetailRow } from '@nuvolau/shared'
import { useT } from '../i18n/i18n'
import { Badge } from './ui'

/** Payable minutes in a set of entries: work only, and only closed ones. */
export function workMinutes(rows: ReportDetailRow[]): number {
  return rows.reduce(
    (sum, row) => (row.endTime && row.kind === 'work' ? sum + (row.minutes ?? 0) : sum),
    0,
  )
}

/** Read-only list of one employee's entries — used by the day drill-down and the employee sheet. */
export function EntriesList({ rows }: { rows: ReportDetailRow[] }) {
  const { t } = useT()
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-stone-400">{t.owner.noEntriesDay}</p>
  }
  return (
    <div className="divide-y divide-stone-100">
      {[...rows]
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((row) => (
          <div
            key={row.entryId}
            className={`flex items-center gap-2 py-2 text-sm ${row.kind === 'pause' ? 'text-stone-400' : ''}`}
          >
            <span className="font-mono tabular-nums">
              {row.startTime} – {row.endTime ?? '…'}
            </span>
            {row.kind === 'pause' && <Badge tone="muted">{t.owner.pauseBadge}</Badge>}
            {!row.endTime && <Badge tone="good">{t.employee.running}</Badge>}
            <span className="ml-auto font-mono text-xs tabular-nums">
              {row.minutes === null ? '' : formatDuration(row.minutes)}
            </span>
          </div>
        ))}
    </div>
  )
}
