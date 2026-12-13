import { TotalsPanel } from '../components/TotalsPanel'

/**
 * Owner home: the totals panel — pick a period, see everyone's hours, export
 * it, or click a name for that employee's entries. Per-day checking lives on
 * the employee sheet, so the weekly grid that used to sit above this is gone.
 */
export function OwnerPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <TotalsPanel />
    </div>
  )
}
