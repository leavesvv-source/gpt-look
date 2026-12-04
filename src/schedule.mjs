// Time-of-day automatic look selection, mirroring bananaeat/xiaoke-look's schedule.

export const SLOT_NAMES = {
  morning: '清晨',
  day: '白天',
  dusk: '黄昏',
  night: '夜晚',
  late: '深夜',
}

export function parseOffset(input) {
  if (typeof input !== 'string') return undefined
  const m = input.trim().match(/^(?:utc|gmt)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i)
  if (!m) return undefined
  const sign = m[1] === '-' ? -1 : 1
  const hours = Number(m[2])
  const mins = Number(m[3] || 0)
  if (hours > 14 || mins >= 60) return undefined
  return sign * (hours * 60 + mins)
}

export function formatOffset(minutes) {
  const sign = minutes >= 0 ? '+' : '-'
  const abs = Math.abs(Math.round(minutes))
  const hh = Math.floor(abs / 60)
  const mm = abs % 60
  return mm ? `UTC${sign}${hh}:${String(mm).padStart(2, '0')}` : `UTC${sign}${hh}`
}

export function localMoment(nowMs = Date.now(), offsetMinutes = null) {
  const offset = typeof offsetMinutes === 'number' && Number.isFinite(offsetMinutes)
    ? offsetMinutes
    : -new Date(nowMs).getTimezoneOffset()
  const shifted = new Date(nowMs + offset * 60_000)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    date: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    offset,
  }
}

export function slotOf(hour) {
  if (hour >= 5 && hour < 9) return 'morning'
  if (hour >= 9 && hour < 16) return 'day'
  if (hour >= 16 && hour < 19) return 'dusk'
  if (hour >= 19 && hour < 23) return 'night'
  return 'late'
}

export function autoThemeId(nowMs = Date.now(), offsetMinutes = null) {
  const m = localMoment(nowMs, offsetMinutes)
  const slot = slotOf(m.hour)
  if (slot === 'morning') return 'morning'
  if (slot === 'day') {
    const dayCycle = ['afternoon', 'cafe', 'rain']
    return dayCycle[m.date % dayCycle.length]
  }
  if (slot === 'dusk') return 'dusk'
  return 'night'
}

export function clockSummary(nowMs = Date.now(), offsetMinutes = null) {
  const m = localMoment(nowMs, offsetMinutes)
  const hhmm = `${String(m.hour).padStart(2, '0')}:${String(m.minute).padStart(2, '0')}`
  const manual = typeof offsetMinutes === 'number' ? '，手动时区' : ''
  return `${m.month} 月 ${m.date} 日 ${hhmm}（${formatOffset(m.offset)}${manual}），${SLOT_NAMES[slotOf(m.hour)]}`
}
