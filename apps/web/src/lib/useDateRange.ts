import { useSearchParams } from 'react-router'
import { monthDaysRange } from '@nuvolau/shared'
import { romeNow } from './dateUtils'

export interface DateRange {
  from: string
  to: string
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Month-to-date, the default period everywhere a range is picked. */
export function defaultRange(): DateRange {
  return monthDaysRange(romeNow().date)
}

/**
 * The picked period lives in the URL (`?from=…&to=…`) so it survives a
 * refresh, can be bookmarked, and travels from the totals panel into an
 * employee's page without either screen owning the other's state. Anything
 * malformed falls back to month-to-date rather than throwing.
 */
export function useDateRange(): [DateRange, (next: DateRange) => void] {
  const [params, setParams] = useSearchParams()
  const from = params.get('from')
  const to = params.get('to')
  const valid = from && to && ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to
  const range: DateRange = valid ? { from, to } : defaultRange()

  const setRange = (next: DateRange) => {
    setParams({ from: next.from, to: next.to }, { replace: true })
  }
  return [range, setRange]
}

/** `?from=…&to=…` for links that carry the current period along. */
export function rangeQuery(range: DateRange): string {
  return `?from=${range.from}&to=${range.to}`
}
