import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Task } from '../types'
import { exportTasksToCSV } from './exportTasks'
import { formatMinutes, getWorklogProgress, parseTimeToMinutes } from './timeTracking'

describe('timeTracking utilities', () => {
  it('parses human-friendly duration strings into exact integer minutes', () => {
    expect(parseTimeToMinutes('2h')).toBe(120)
    expect(parseTimeToMinutes('45m')).toBe(45)
    expect(parseTimeToMinutes('1h 30m')).toBe(90)
    expect(parseTimeToMinutes('1.5h')).toBe(90)
    expect(parseTimeToMinutes('2d')).toBe(960)
    expect(parseTimeToMinutes('2')).toBe(120)
    expect(parseTimeToMinutes('45')).toBe(45)
    expect(parseTimeToMinutes('')).toBeNull()
    expect(parseTimeToMinutes('invalid')).toBeNull()
    expect(parseTimeToMinutes('0h')).toBeNull()
  })

  it('formats minutes cleanly and computes overtime progress flags', () => {
    expect(formatMinutes(0)).toBe('0m')
    expect(formatMinutes(45)).toBe('45m')
    expect(formatMinutes(120)).toBe('2h')
    expect(formatMinutes(95)).toBe('1h 35m')

    const onTrack = getWorklogProgress(60, 120)
    expect(onTrack.progressPercent).toBe(50)
    expect(onTrack.isOvertime).toBe(false)
    expect(onTrack.remainingMinutes).toBe(60)
    expect(onTrack.labelText).toBe('1h / 2h (50%)')

    const overtime = getWorklogProgress(150, 120)
    expect(overtime.progressPercent).toBe(100)
    expect(overtime.isOvertime).toBe(true)
    expect(overtime.remainingMinutes).toBe(0)
  })
})

describe('exportTasksToCSV utility', () => {
  const OriginalBlob = globalThis.Blob

  afterEach(() => {
    globalThis.Blob = OriginalBlob
    vi.restoreAllMocks()
  })

  it('generates RFC 4180 escaped CSV with UTF-8 BOM and triggers download', () => {
    const capturedParts: BlobPart[][] = []

    globalThis.Blob = class MockBlob extends OriginalBlob {
      constructor(parts: BlobPart[] = [], options?: BlobPropertyBag) {
        capturedParts.push(parts)
        super(parts, options)
      }
    } as typeof Blob

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-csv'),
      revokeObjectURL: vi.fn(),
    })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const sampleTasks: Task[] = [
      {
        id: 't-1',
        title: 'Fix "Quote", Comma bug',
        description: 'Line 1\nLine 2',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        position: 0,
        dueDate: '2026-01-15T00:00:00.000Z',
        estimatedMinutes: 90,
        projectId: 'p-1',
        assigneeId: null,
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-01-02T10:00:00.000Z',
        worklogs: [{ id: 'w-1', durationMinutes: 45 }],
        subtasks: [
          { id: 's-1', completed: true },
          { id: 's-2', completed: false },
        ],
        taskLabels: [{ label: { id: 'l-1', name: 'Backend', color: '#3B82F6' } }],
      },
    ]

    exportTasksToCSV(sampleTasks, 'Core API')

    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(capturedParts).toHaveLength(1)

    const csvOutput = String(capturedParts[0][0])
    expect(csvOutput.startsWith('\uFEFF')).toBe(true)
    expect(csvOutput).toContain('"Fix ""Quote"", Comma bug"')
    expect(csvOutput).toContain('"1/2"')
    expect(csvOutput).toContain('"1h 30m"')
    expect(csvOutput).toContain('"45m"')
    expect(csvOutput).toContain('"Backend"')
  })
})
