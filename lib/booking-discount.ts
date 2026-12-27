import 'server-only'

import { isKoreanLashLiftService } from '@/lib/service-display'
import type { Service } from '@/lib/types'

function configuredMemberCode() {
  return process.env.BOOKING_MEMBER_DISCOUNT_CODE?.trim().toUpperCase()
}

export function isBookingDiscountEnabled() {
  return Boolean(configuredMemberCode())
}

export function getBookingDiscount(code: string, service: Service) {
  const configuredCode = configuredMemberCode()
  if (!configuredCode || code.trim().toUpperCase() !== configuredCode) {
    return null
  }

  const { price_pence: price, deposit_pence: deposit } = service
  if (!isKoreanLashLiftService(service) || !price || price <= 0 || deposit <= 0) {
    return null
  }

  const discountPence = Math.round(price * 0.2)
  const finalPricePence = price - discountPence
  if (finalPricePence < deposit) return null

  return {
    code: configuredCode,
    discountPence,
    finalPricePence,
    depositPence: deposit,
  }
}

export const invalidDiscountMessage = 'This code is invalid or does not apply to this treatment.'
