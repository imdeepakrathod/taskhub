const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function toValidDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Formats a date consistently as "7 Nov 2026" across locales. */
export function formatDisplayDate(value: string | Date): string {
  const date = toValidDate(value)
  if (!date) return ''

  const day = date.getDate()
  const month = SHORT_MONTHS[date.getMonth()]
  const year = date.getFullYear()
  return `${day} ${month} ${year}`
}

/** Returns a local calendar day key (YYYY-MM-DD) for grouping items by date. */
export function getLocalDateKey(value: string | Date): string {
  const date = toValidDate(value)
  if (!date) return 'unknown'

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Formats a date group label as Today, Yesterday, or "7 Nov 2026". */
export function formatActivityDateGroup(value: string | Date, now = new Date()): string {
  const date = toValidDate(value)
  if (!date) return ''

  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const dayDiff = Math.round((todayStart - targetStart) / 86_400_000)

  if (dayDiff === 0) return 'Today'
  if (dayDiff === 1) return 'Yesterday'
  return formatDisplayDate(date)
}
