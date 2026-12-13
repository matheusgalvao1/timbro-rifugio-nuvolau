import type { Row, Worksheet } from 'exceljs'
import { decimalHours, type ReportDetailRow, type ReportSummaryRow } from '@nuvolau/shared'
import { DEFAULT_LANG, dictionaries } from '../i18n/dictionaries'
import { formatDayParts, romeNow } from './dateUtils'
import type { DateRange } from './useDateRange'

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const MINUTES_PER_DAY = 1440
const RULE = 'FFD6D3D1'

export interface ExportCell {
  value: string | number
  /** Excel number format; durations are stored as a fraction of a day. */
  numFmt?: string
}

export interface ExportColumn {
  header: string
  width: number
  align: 'left' | 'right'
}

export interface ExportSheet {
  /** Worksheet tab name (31 characters max in Excel). */
  name: string
  /** Lines above the table: who, which period, when it was exported. */
  heading: string[]
  columns: ExportColumn[]
  rows: ExportCell[][]
  total?: ExportCell[]
}

/**
 * The exported file is read by the owner and her accountant, not by whoever
 * happens to be looking at the screen — so it always uses the shipping
 * language, like the WhatsApp share message does.
 */
const t = dictionaries[DEFAULT_LANG]

const text = (value: string): ExportCell => ({ value })
const count = (value: number): ExportCell => ({ value, numFmt: '0' })
/** `[h]:mm` keeps durations over 24h readable (152:30) and still summable. */
const duration = (minutes: number): ExportCell => ({ value: minutes / MINUTES_PER_DAY, numFmt: '[h]:mm' })
const decimal = (minutes: number): ExportCell => ({ value: decimalHours(minutes), numFmt: '0.00' })

function periodLines(range: DateRange): string[] {
  const now = romeNow()
  return [
    `${t.owner.period}: ${range.from} → ${range.to}`,
    `${t.owner.exportedOn}: ${now.date} ${now.time}`,
  ]
}

function runningNote(count: number): string {
  return t.owner.runningNote.replace('{n}', String(count))
}

function displayName(row: { displayName: string; isActive: boolean }): string {
  return row.isActive ? row.displayName : `${row.displayName} (${t.owner.inactive})`
}

/** One row per employee: the pay sheet for a period. */
export function totalsSheet(
  rows: ReportSummaryRow[],
  range: DateRange,
  runningCount = 0,
): ExportSheet {
  const totalMinutes = rows.reduce((sum, row) => sum + row.totalMinutes, 0)
  const heading = [`${t.appName} — ${t.owner.totalsTitle}`, ...periodLines(range)]
  if (runningCount > 0) heading.push(runningNote(runningCount))

  return {
    name: t.owner.totalsTitle,
    heading,
    columns: [
      { header: t.owner.colName, width: 26, align: 'left' },
      { header: t.username, width: 18, align: 'left' },
      { header: t.owner.colDays, width: 8, align: 'right' },
      { header: t.owner.colHours, width: 11, align: 'right' },
      { header: t.owner.colDecimalHours, width: 14, align: 'right' },
    ],
    rows: rows.map((row) => [
      text(displayName(row)),
      text(row.username),
      count(row.dayCount),
      duration(row.totalMinutes),
      decimal(row.totalMinutes),
    ]),
    total: [
      text(t.employee.monthTotal),
      text(''),
      text(''),
      duration(totalMinutes),
      decimal(totalMinutes),
    ],
  }
}

/** One row per entry for a single employee: the audit trail behind a total. */
export function employeeSheet(
  employee: { displayName: string; username: string; isActive: boolean },
  rows: ReportDetailRow[],
  range: DateRange,
): ExportSheet {
  const workMinutes = rows.reduce(
    (sum, row) => (row.endTime && row.kind === 'work' ? sum + (row.minutes ?? 0) : sum),
    0,
  )
  const runningCount = rows.filter((row) => !row.endTime).length
  const heading = [
    displayName(employee),
    `${t.username}: ${employee.username}`,
    ...periodLines(range),
    t.owner.pauseNote,
  ]
  if (runningCount > 0) heading.push(runningNote(runningCount))

  return {
    name: t.owner.sheetDetail,
    heading,
    columns: [
      { header: t.date, width: 12, align: 'left' },
      { header: t.owner.colWeekday, width: 10, align: 'left' },
      { header: t.employee.start, width: 9, align: 'left' },
      { header: t.employee.end, width: 9, align: 'left' },
      { header: t.owner.colDuration, width: 11, align: 'right' },
      { header: t.owner.colDecimalHours, width: 14, align: 'right' },
      { header: t.employee.entryType, width: 10, align: 'left' },
    ],
    rows: rows.map((row) => {
      const payable = row.kind === 'work' && row.minutes !== null
      return [
        text(row.workDate),
        text(formatDayParts(row.workDate, DEFAULT_LANG).weekday),
        // Times stay text: `24:00` is a legal value here and is not a time of
        // day Excel can hold.
        text(row.startTime),
        text(row.endTime ?? t.employee.running),
        row.minutes === null ? text('') : duration(row.minutes),
        payable ? decimal(row.minutes ?? 0) : text(''),
        text(row.kind === 'pause' ? t.employee.pauseBadge : t.employee.workBadge),
      ]
    }),
    total: [
      text(t.employee.monthTotal),
      text(''),
      text(''),
      text(''),
      duration(workMinutes),
      decimal(workMinutes),
      text(''),
    ],
  }
}

/** ASCII filenames: they end up in mail attachments and accountant folders. */
export function totalsFilename(range: DateRange): string {
  return `nuvolau-totali_${range.from}_${range.to}.xlsx`
}

export function employeeFilename(username: string, range: DateRange): string {
  return `nuvolau-${username}_${range.from}_${range.to}.xlsx`
}

function writeRow(row: Row, cells: ExportCell[], columns: ExportColumn[]): Row {
  cells.forEach((cell, index) => {
    const target = row.getCell(index + 1)
    target.value = cell.value
    if (cell.numFmt) target.numFmt = cell.numFmt
    target.alignment = { horizontal: columns[index]?.align ?? 'left' }
  })
  return row
}

function buildSheet(workbook: { addWorksheet(name: string): Worksheet }, spec: ExportSheet): void {
  const sheet = workbook.addWorksheet(spec.name.slice(0, 31))
  spec.columns.forEach((column, index) => {
    sheet.getColumn(index + 1).width = column.width
  })

  spec.heading.forEach((line, index) => {
    const row = sheet.getRow(index + 1)
    row.getCell(1).value = line
    if (index === 0) row.font = { bold: true, size: 13 }
  })

  // heading lines, one blank row, then the table header
  const headerRowIndex = spec.heading.length + 2
  const headerRow = sheet.getRow(headerRowIndex)
  spec.columns.forEach((column, index) => {
    const cell = headerRow.getCell(index + 1)
    cell.value = column.header
    cell.font = { bold: true }
    cell.alignment = { horizontal: column.align, vertical: 'middle' }
    cell.border = { bottom: { style: 'thin', color: { argb: RULE } } }
  })

  for (const cells of spec.rows) writeRow(sheet.addRow([]), cells, spec.columns)

  if (spec.total) {
    sheet.addRow([])
    const totalRow = writeRow(sheet.addRow([]), spec.total, spec.columns)
    totalRow.font = { bold: true }
    totalRow.border = { top: { style: 'thin', color: { argb: RULE } } }
  }

  sheet.views = [{ state: 'frozen', ySplit: headerRowIndex }]
  sheet.autoFilter = {
    from: { row: headerRowIndex, column: 1 },
    to: { row: headerRowIndex, column: spec.columns.length },
  }
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Builds the workbook in the browser and downloads it. `exceljs` is a few
 * hundred kB, so it is imported on demand and never lands in the first load.
 */
export async function downloadXlsx(filename: string, sheets: ExportSheet[]): Promise<void> {
  const mod = (await import('exceljs')) as typeof import('exceljs') & {
    default?: typeof import('exceljs')
  }
  const Workbook = mod.Workbook ?? mod.default?.Workbook
  if (!Workbook) throw new Error('exceljs did not load')

  const workbook = new Workbook()
  workbook.creator = t.appName
  for (const spec of sheets) buildSheet(workbook, spec)

  const buffer = await workbook.xlsx.writeBuffer()
  saveBlob(new Blob([buffer as BlobPart], { type: XLSX_MIME }), filename)
}
