import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import {
  getFallbackAvailabilitySlots,
  isMissingDatabaseConfig,
} from '@/lib/service-fallbacks'
import { BlockedTime, Booking, TimeSlot } from '@/lib/types'
import {
  addMinutesToLocalDateTime,
  getAppointmentDateKey,
  localDateTimeToUtcIso,
} from '@/lib/appointment-time'

export const dynamic = 'force-dynamic'

const DAYS_TO_SEARCH = 60
const MAX_DATES = 6

type UpcomingDate = {
  date: string
  slots: TimeSlot[]
}

function slotIsAvailable({
  date,
  start,
  end,
  blocked,
  bookings,
}: {
  date: string
  start: string
  end: string
  blocked: BlockedTime[]
  bookings: Pick<Booking, 'start_at' | 'end_at'>[]
}) {
  const slotStart = new Date(localDateTimeToUtcIso(date, start))
  const slotEnd = new Date(localDateTimeToUtcIso(date, end))

  if (slotStart <= new Date()) return false

  const overlaps = (startAt: string, endAt: string) =>
    new Date(startAt) < slotEnd && new Date(endAt) > slotStart

  return !(
    blocked.some((entry) => overlaps(entry.start_at, entry.end_at)) ||
    bookings.some((entry) => overlaps(entry.start_at, entry.end_at))
  )
}

function createDateRange() {
  const firstDate = getAppointmentDateKey(new Date())
  const dates: string[] = []
  let cursor = { date: firstDate, time: '00:00' }

  for (let index = 0; index < DAYS_TO_SEARCH; index += 1) {
    dates.push(cursor.date)
    cursor = addMinutesToLocalDateTime(cursor.date, cursor.time, 24 * 60)
  }

  return dates
}

export async function GET(request: NextRequest) {
  const serviceId = request.nextUrl.searchParams.get('serviceId')

  if (!serviceId) {
    return NextResponse.json({ error: 'serviceId is required' }, { status: 400 })
  }

  const dates = createDateRange()
  const firstDate = dates[0]
  const lastDate = dates.at(-1)!

  try {
    const sql = getDb()
    const [service, slotRows] = await Promise.all([
      sql`
        SELECT id
        FROM services
        WHERE id = ${serviceId}
        AND active = true
      `,
      sql`
        SELECT date::text AS date, start_time, end_time
        FROM availability_slots
        WHERE date >= ${firstDate}::date
        AND date <= ${lastDate}::date
        ORDER BY date ASC, start_time ASC
      `,
    ])

    if (service.length === 0) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 })
    }

    const windowStart = localDateTimeToUtcIso(firstDate, '00:00')
    const dayAfterLast = addMinutesToLocalDateTime(lastDate, '00:00', 24 * 60)
    const windowEnd = localDateTimeToUtcIso(dayAfterLast.date, dayAfterLast.time)

    const [blockedRows, bookingRows] = await Promise.all([
      sql`
        SELECT id, start_at, end_at, reason
        FROM blocked_times
        WHERE start_at < ${windowEnd}::timestamptz
        AND end_at > ${windowStart}::timestamptz
      `,
      sql`
        SELECT start_at, end_at
        FROM bookings
        WHERE start_at < ${windowEnd}::timestamptz
        AND end_at > ${windowStart}::timestamptz
        AND status IN ('confirmed', 'pending_payment')
        AND (status != 'pending_payment' OR expires_at > now())
      `,
    ])
    const blocked = blockedRows as BlockedTime[]
    const bookings = bookingRows as Pick<Booking, 'start_at' | 'end_at'>[]

    const slotsByDate = new Map<string, TimeSlot[]>()

    for (const row of slotRows) {
      const date = String(row.date).slice(0, 10)
      const start = String(row.start_time).slice(0, 5)
      const end = String(row.end_time).slice(0, 5)

      if (!slotIsAvailable({ date, start, end, blocked, bookings })) continue

      const existing = slotsByDate.get(date) ?? []
      existing.push({ start, end, available: true })
      slotsByDate.set(date, existing)
    }

    const availability: UpcomingDate[] = dates
      .map((date) => ({ date, slots: slotsByDate.get(date) ?? [] }))
      .filter((entry) => entry.slots.length > 0)
      .slice(0, MAX_DATES)

    return NextResponse.json({ availability })
  } catch (error) {
    if (isMissingDatabaseConfig(error)) {
      const availability = dates
        .map((date) => ({
          date,
          slots: getFallbackAvailabilitySlots(date).filter((slot) => slot.available),
        }))
        .filter((entry) => entry.slots.length > 0)
        .slice(0, MAX_DATES)

      return NextResponse.json({ preview: true, availability })
    }

    console.error('Upcoming availability lookup error:', error)
    return NextResponse.json(
      { error: 'Failed to load upcoming availability' },
      { status: 500 }
    )
  }
}
