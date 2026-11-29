/**
 * Utility functions for parsing, formatting, and calculating Jira-style worklogs and time tracking.
 */

/**
 * Parses user input strings like "2h", "45m", "1h 30m", "1.5h", "2d" into total minutes.
 * Returns null if the input cannot be parsed.
 */
export function parseTimeToMinutes(input: string): number | null {
  const trimmed = input.trim().toLowerCase()
  if (!trimmed) return null

  // If pure number (e.g. "2" or "1.5")
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const val = parseFloat(trimmed)
    if (isNaN(val) || val <= 0) return null
    // If <= 12, assume hours (e.g. "2" = 2h), otherwise assume minutes (e.g. "45" = 45m)
    return Math.round(val <= 12 ? val * 60 : val)
  }

  let totalMinutes = 0
  let matched = false

  // Match days: e.g. "2d" (1 working day = 8 hours = 480 mins)
  const daysMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*d(?:ays?)?/)
  if (daysMatch) {
    totalMinutes += parseFloat(daysMatch[1]) * 480
    matched = true
  }

  // Match hours: e.g. "2h", "1.5h", "2hrs"
  const hoursMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*h(?:(?:ou)?rs?)?/)
  if (hoursMatch) {
    totalMinutes += parseFloat(hoursMatch[1]) * 60
    matched = true
  }

  // Match minutes: e.g. "30m", "45mins"
  const minsMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?/)
  if (minsMatch) {
    totalMinutes += parseFloat(minsMatch[1])
    matched = true
  }

  if (!matched || isNaN(totalMinutes) || totalMinutes <= 0) {
    return null
  }

  return Math.round(totalMinutes)
}

/**
 * Formats total minutes into a clean human-readable duration (e.g. 90 -> "1h 30m", 120 -> "2h", 45 -> "45m").
 */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return '0m'
  }

  const hours = Math.floor(minutes / 60)
  const remainingMins = Math.round(minutes % 60)

  if (hours > 0 && remainingMins > 0) {
    return `${hours}h ${remainingMins}m`
  }

  if (hours > 0) {
    return `${hours}h`
  }

  return `${remainingMins}m`
}

/**
 * Calculates progress percentage, overtime status, and formatted progress text.
 */
export function getWorklogProgress(
  loggedMinutes: number,
  estimatedMinutes: number | null | undefined,
) {
  if (!estimatedMinutes || estimatedMinutes <= 0) {
    return {
      progressPercent: 0,
      isOvertime: false,
      remainingMinutes: null,
      labelText: `${formatMinutes(loggedMinutes)} logged`,
      colorClass: 'bg-indigo-600 dark:bg-indigo-500',
    }
  }

  const percent = Math.round((loggedMinutes / estimatedMinutes) * 100)
  const isOvertime = loggedMinutes > estimatedMinutes
  const remainingMinutes = Math.max(0, estimatedMinutes - loggedMinutes)

  let colorClass = 'bg-indigo-600 dark:bg-indigo-500'
  if (isOvertime) {
    colorClass = 'bg-amber-500 dark:bg-amber-400'
  } else if (percent === 100) {
    colorClass = 'bg-green-600 dark:bg-green-500'
  }

  return {
    progressPercent: Math.min(percent, 100),
    actualPercent: percent,
    isOvertime,
    remainingMinutes,
    labelText: `${formatMinutes(loggedMinutes)} / ${formatMinutes(estimatedMinutes)} (${percent}%)`,
    colorClass,
  }
}
