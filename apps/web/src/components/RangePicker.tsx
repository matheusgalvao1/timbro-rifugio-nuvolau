import { useState } from 'react'
import { monthKeyToRange, romeNow, shiftMonthKey } from '../lib/dateUtils'
import type { DateRange } from '../lib/useDateRange'
import { useT } from '../i18n/i18n'
import { Field, Input } from './ui'

/**
 * Period picker shared by the totals panel and the employee sheet: two date
 * inputs plus month shortcuts. Controlled — the range itself lives in the URL
 * (see `useDateRange`), so both screens behave identically.
 */
export function RangePicker({
  range,
  onChange,
}: {
  range: DateRange
  onChange: (next: DateRange) => void
}) {
  const { t } = useT()
  const [today] = useState(() => romeNow().date)
  const thisMonth = today.slice(0, 7)
  const lastMonth = shiftMonthKey(thisMonth, -1)

  const chipClass = (on: boolean): string =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition ${
      on ? 'bg-brand-600 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-300 hover:bg-stone-50'
    }`
  const isPreset = (key: string) => {
    const preset = monthKeyToRange(key)
    return range.from === preset.from && range.to === preset.to
  }
  const setMonth = (key: string) => onChange(monthKeyToRange(key))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => setMonth(thisMonth)} className={chipClass(isPreset(thisMonth))}>
          {t.owner.thisMonth}
        </button>
        <button onClick={() => setMonth(lastMonth)} className={chipClass(isPreset(lastMonth))}>
          {t.owner.lastMonth}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t.owner.from}>
          <Input
            type="date"
            value={range.from}
            max={range.to}
            onChange={(event) => {
              const value = event.target.value
              if (value) onChange({ from: value, to: range.to })
            }}
          />
        </Field>
        <Field label={t.owner.to}>
          <Input
            type="date"
            value={range.to}
            min={range.from}
            onChange={(event) => {
              const value = event.target.value
              if (value) onChange({ from: range.from, to: value })
            }}
          />
        </Field>
      </div>
    </div>
  )
}
