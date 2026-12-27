'use client'

import { useState, type FormEvent } from 'react'
import { BookingData } from './booking-wizard'
import { Service, formatPence, formatDuration } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChevronLeft, Loader2, Calendar, Clock, User, Mail, Phone } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { getAppointmentLocationDetails } from '@/lib/appointment-location'
import { isKoreanLashLiftService, isPatchTestService } from '@/lib/service-display'
import type { getBookingDiscount } from '@/lib/booking-discount'

export function ReviewStep({
  data,
  discountEnabled,
  service,
  onBack,
}: {
  data: BookingData
  discountEnabled: boolean
  service: Service
  onBack: () => void
}) {
  const [submitting, setSubmitting] = useState(false)
  const [code, setCode] = useState('')
  const [discount, setDiscount] = useState<ReturnType<typeof getBookingDiscount>>(null)
  const [codeError, setCodeError] = useState('')
  const [checkingCode, setCheckingCode] = useState(false)

  const formattedDate = format(new Date(data.date), 'EEEE d MMMM yyyy')
  const isFreeBooking = service.deposit_pence <= 0
  const isPatchTest = isPatchTestService(service)
  const canApplyCode =
    discountEnabled && !isFreeBooking && isKoreanLashLiftService(service) && (service.price_pence ?? 0) > 0
  const depositPence = discount?.depositPence ?? service.deposit_pence
  const totalPence = discount?.finalPricePence ?? service.price_pence
  const remainingPence =
    totalPence && totalPence > depositPence
      ? totalPence - depositPence
      : null
  const locationDetails = getAppointmentLocationDetails(service.name)

  async function applyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!code.trim() || checkingCode || submitting) return

    setCheckingCode(true)
    setCodeError('')
    try {
      const response = await fetch('/api/bookings/discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceId: service.id, promotionCode: code }),
      })
      const result = await response.json()
      if (!response.ok) {
        setCodeError(result.error || 'Could not check the code. Please try again.')
        return
      }
      setDiscount(result)
      setCode('')
    } catch {
      setCodeError('Could not check the code. Please try again.')
    } finally {
      setCheckingCode(false)
    }
  }

  async function handleConfirm() {
    setSubmitting(true)
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: data.serviceId,
          date: data.date,
          time: data.time,
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          phone: data.phone.trim(),
          notes: data.notes.trim() || null,
          promotionCode: discount?.code,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error || 'Failed to create booking')
        setSubmitting(false)
        return
      }

      const result = await res.json()

      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl
      } else {
        toast.error('Could not create checkout session')
        setSubmitting(false)
      }
    } catch {
      toast.error('Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5 md:gap-8">
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1 focus-visible:ring-2 focus-visible:ring-primary" disabled={submitting}>
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <h2 className="text-lg md:text-xl font-medium text-foreground">Review & Pay</h2>
      </div>

      <div className="rounded-xl border border-border/60 bg-card p-6 md:p-8">
        <h3 className="mb-4 font-medium text-foreground">{service.name}</h3>
        <div className="flex flex-col gap-3 text-sm">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Calendar className="h-4 w-4 shrink-0" />
            {formattedDate}
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <Clock className="h-4 w-4 shrink-0" />
            {data.time} &middot; {formatDuration(service.duration_minutes)}
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <User className="h-4 w-4 shrink-0" />
            {data.name}
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <Mail className="h-4 w-4 shrink-0" />
            {data.email}
          </div>
          <div className="flex items-center gap-3 text-muted-foreground">
            <Phone className="h-4 w-4 shrink-0" />
            {data.phone}
          </div>
          {data.notes && (
            <p className="mt-1 text-muted-foreground">
              Notes: {data.notes}
            </p>
          )}
        </div>

        {locationDetails.href && (
          <div className="mt-5 rounded-lg bg-muted p-4 text-sm">
            <p className="font-medium text-foreground">{locationDetails.label}</p>
            <p className="mt-1 leading-6 text-muted-foreground">{locationDetails.value}</p>
            <a
              href={locationDetails.href}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex font-medium text-foreground underline underline-offset-4"
            >
              {locationDetails.linkLabel}
            </a>
          </div>
        )}

        <div className="mt-6 border-t border-border/60 pt-4">
          {canApplyCode && (
            <div className="mb-4 border-b border-border/60 pb-4">
              {discount ? (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                  <p role="status">Discount applied. You save {formatPence(discount.discountPence)}.</p>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="px-0"
                    onClick={() => setDiscount(null)}
                    disabled={submitting}
                  >
                    Remove code
                  </Button>
                </div>
              ) : (
                <details>
                  <summary className="w-fit cursor-pointer rounded-sm py-2 text-sm text-muted-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                    Have a discount code?
                  </summary>
                  <form onSubmit={applyCode} className="mt-2 flex max-w-sm gap-2">
                    <Input
                      value={code}
                      onChange={(event) => {
                        setCode(event.target.value)
                        setCodeError('')
                      }}
                      aria-label="Discount code"
                      aria-describedby={codeError ? 'booking-code-error' : undefined}
                      aria-invalid={Boolean(codeError)}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={64}
                      placeholder="Discount code"
                      disabled={submitting || checkingCode}
                    />
                    <Button type="submit" variant="outline" disabled={!code.trim() || submitting || checkingCode}>
                      {checkingCode ? 'Checking…' : 'Apply'}
                    </Button>
                  </form>
                  {codeError && <p id="booking-code-error" role="alert" className="mt-2 text-sm text-destructive">{codeError}</p>}
                </details>
              )}
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {isFreeBooking
                ? 'Payment due now'
                : isPatchTest
                  ? 'Refundable deposit to pay now'
                  : 'Deposit to pay now'}
            </span>
            <span className="text-lg font-medium text-foreground">
              {isFreeBooking ? 'Free' : formatPence(depositPence)}
            </span>
          </div>
          {!isFreeBooking && (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              {isPatchTest
                ? 'This £5 attendance deposit is refunded once you attend your patch test.'
                : 'Deposits are non-refundable once the booking has been made.'}
            </p>
          )}
          {remainingPence !== null && (
            <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>Remaining balance (pay at appointment)</span>
              <span>{formatPence(remainingPence)}</span>
            </div>
          )}
        </div>
      </div>

      <Button
        onClick={handleConfirm}
        disabled={submitting || checkingCode}
        size="lg"
        className="rounded-full focus-visible:ring-2 focus-visible:ring-primary"
      >
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creating booking...
          </>
        ) : (
          isFreeBooking
            ? 'Confirm free booking'
            : isPatchTest
              ? `Pay refundable deposit ${formatPence(depositPence)}`
              : `Pay Deposit ${formatPence(depositPence)}`
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        {isFreeBooking
          ? 'No payment is needed for this appointment. You will receive a confirmation email once it is booked.'
          : isPatchTest
            ? 'You will be redirected to our secure payment provider to complete your refundable patch test deposit. It is refunded once you attend your patch test.'
            : 'You will be redirected to our secure payment provider to complete your deposit. Your appointment will be held for 30 minutes while you complete payment. Deposits are non-refundable once the booking has been made.'}
      </p>
    </div>
  )
}
