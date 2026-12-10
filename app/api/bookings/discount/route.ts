import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getBookingDiscount, invalidDiscountMessage } from '@/lib/booking-discount'
import { getDb } from '@/lib/db'
import { enforceRateLimit } from '@/lib/rate-limit'
import { normalisePublicService } from '@/lib/service-display'
import type { Service } from '@/lib/types'

const discountSchema = z.object({
  serviceId: z.string().uuid(),
  promotionCode: z.string().trim().min(1).max(64),
})

export async function POST(request: NextRequest) {
  const parsed = discountSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid discount code.' }, { status: 400 })
  }

  try {
    const limited = await enforceRateLimit(request, {
      bucket: 'booking-discount',
      limit: 10,
      windowMs: 15 * 60 * 1000,
    })
    if (limited) return limited

    const { serviceId, promotionCode } = parsed.data
    const sql = getDb()
    const [service] = await sql`SELECT * FROM services WHERE id = ${serviceId} AND active = true`
    const discount = service
      ? getBookingDiscount(promotionCode, normalisePublicService(service as Service))
      : null

    if (!discount) {
      return NextResponse.json({ error: invalidDiscountMessage }, { status: 400 })
    }

    return NextResponse.json(discount, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Booking discount check failed:', error)
    return NextResponse.json({ error: 'Could not check the code. Please try again.' }, { status: 503 })
  }
}
