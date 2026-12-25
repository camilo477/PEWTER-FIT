import type { WorkoutStopwatch } from './types/workout'

export type StopwatchAction = 'start' | 'pause' | 'resume' | 'finish' | 'reopen'

export function elapsedTime(watch: WorkoutStopwatch, now: number) {
  return watch.elapsedMs + (watch.status === 'running' ? Math.max(0, now - watch.resumedAt) : 0)
}

export function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, '0')).join(':')
}

export function nextStopwatch(
  watch: WorkoutStopwatch | undefined, action: StopwatchAction, now: number,
): WorkoutStopwatch | undefined {
  if (!watch) {
    if (action !== 'start') return
    return { startedAt: now, elapsedMs: 0, status: 'running', resumedAt: now }
  }

  const startedAt = watch.startedAt
  const elapsedMs = elapsedTime(watch, now)
  if (action === 'pause' && watch.status === 'running') {
    return { startedAt, elapsedMs, status: 'paused', pausedAt: now }
  }
  if ((action === 'resume' && watch.status === 'paused') ||
      (action === 'reopen' && watch.status === 'finished')) {
    return { startedAt, elapsedMs, status: 'running', resumedAt: now }
  }
  if (action === 'finish' && watch.status !== 'finished') {
    return { startedAt, elapsedMs, status: 'finished', finishedAt: now }
  }
}
