'use client'

import { useState, useEffect, useRef } from 'react'
import { Service, TimeSlot, formatDuration } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { ChevronLeft, Loader2, CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'
import { format, addDays, isBefore, startOfDay } from 'date-fns'

type UpcomingAvailability = {
  date: string
  slots: TimeSlot[]
}

function toCalendarDate(date: string) {
  return new Date(`${date}T12:00:00`)
}

export function DateTimeStep({
  service,
  selectedDate,
  selectedTime,
  onSelect,
  onBack,
}: {
  service: Service
  selectedDate: string
  selectedTime: string
  onSelect: (date: string, time: string) => void
  onBack: () => void
}) {
  const [date, setDate] = useState<Date | undefined>(
    selectedDate ? toCalendarDate(selectedDate) : undefined
  )

  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [loading, setLoading] = useState(false)
  const [chosenTime, setChosenTime] = useState(selectedTime)
  const [upcomingAvailability, setUpcomingAvailability] = useState<UpcomingAvailability[]>([])
  const [upcomingLoading, setUpcomingLoading] = useState(true)
  const timeToPreserveDuringLookup = useRef(selectedTime || null)

  const today = startOfDay(new Date())
  const maxDate = addDays(today, 60)

  useEffect(() => {
    const controller = new AbortController()

    setUpcomingLoading(true)
    fetch(`/api/availability/next?serviceId=${service.id}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load availability')
        return response.json()
      })
      .then((data) => setUpcomingAvailability(data.availability || []))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setUpcomingAvailability([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setUpcomingLoading(false)
      })

    return () => controller.abort()
  }, [service.id])

  useEffect(() => {
    if (!date) return

    setLoading(true)
    const preservedTime = timeToPreserveDuringLookup.current
    timeToPreserveDuringLookup.current = null

    if (!preservedTime) setChosenTime('')

    const dateStr = format(date, 'yyyy-MM-dd')

    fetch(`/api/availability?date=${dateStr}&serviceId=${service.id}`)
      .then((r) => r.json())
      .then((data) => {
        const nextSlots = data.slots || []
        setSlots(nextSlots)

        if (
          preservedTime &&
          !nextSlots.some((slot: TimeSlot) =>
            slot.available && slot.start.slice(0, 5) === preservedTime
          )
        ) {
          setChosenTime('')
        }
      })
      .catch(() => setSlots([]))
      .finally(() => setLoading(false))
  }, [date, service.id])

  const availableSlots = slots.filter((s) => s.available)

  function chooseUpcomingSlot(nextDate: string, time: string) {
    timeToPreserveDuringLookup.current = time
    setDate(toCalendarDate(nextDate))
    setChosenTime(time)
  }

  function chooseCalendarDate(nextDate: Date | undefined) {
    timeToPreserveDuringLookup.current = null
    setChosenTime('')
    setDate(nextDate)
  }

  return (
    <div className="flex flex-col gap-5 md:gap-8">

      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="gap-1 focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <h2 className="text-lg md:text-xl font-medium text-foreground">Pick a date & time</h2>
      </div>

      {/* Service info */}
      <p className="text-sm text-muted-foreground">
        {service.name} &middot; {formatDuration(service.duration_minutes)}
      </p>

      <section aria-labelledby="next-available-heading" className="border-y border-border/70 py-5 sm:py-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Limited appointments
            </p>
            <h3 id="next-available-heading" className="mt-2 text-lg font-medium text-foreground">
              Next available appointments
            </h3>
          </div>
          <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        </div>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Choose a time below, or search another date if you need something different.
        </p>

        {upcomingLoading && (
          <div className="flex items-center gap-2 py-7 text-sm text-muted-foreground" aria-live="polite">
            <Loader2 className="h-4 w-4 animate-spin" />
            Finding the next appointments…
          </div>
        )}

        {!upcomingLoading && upcomingAvailability.length === 0 && (
          <p className="py-5 text-sm leading-6 text-muted-foreground">
            There are no upcoming online appointments in the next 60 days. Please contact Hauslash for help finding a time.
          </p>
        )}

        {!upcomingLoading && upcomingAvailability.length > 0 && (
          <div className="mt-5 grid gap-px overflow-hidden border border-border/70 bg-border/70 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingAvailability.map((entry) => (
              <div key={entry.date} className="bg-card p-4 sm:p-5">
                <p className="text-sm font-semibold text-foreground">
                  {format(toCalendarDate(entry.date), 'EEEE d MMMM')}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {entry.slots.map((slot) => {
                    const time = slot.start.slice(0, 5)
                    const isChosen = date && format(date, 'yyyy-MM-dd') === entry.date && chosenTime === time

                    return (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => chooseUpcomingSlot(entry.date, time)}
                        className={cn(
                          'min-h-10 rounded-full border px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary',
                          isChosen
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-foreground hover:border-primary hover:text-primary'
                        )}
                        aria-pressed={isChosen}
                      >
                        {time}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {chosenTime && date && (
        <Button
          onClick={() => onSelect(format(date, 'yyyy-MM-dd'), chosenTime)}
          className="w-full rounded-full focus-visible:ring-2 focus-visible:ring-primary sm:w-auto sm:px-8"
        >
          Continue with {format(date, 'EEE d MMM')} at {chosenTime}
        </Button>
      )}

      <details className="group border-b border-border/70 pb-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-2 text-sm font-semibold text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
          Search another date
          <span className="text-xl font-normal leading-none text-muted-foreground transition-transform group-open:rotate-45" aria-hidden="true">+</span>
        </summary>
        <p className="mt-1 text-sm text-muted-foreground">Use the calendar to check another date within the next 60 days.</p>

        <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-start">
        <div className="flex justify-center overflow-x-auto sm:justify-start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={chooseCalendarDate}

            /* FIXED: Sundays no longer disabled */
            disabled={(d) =>
              isBefore(d, today) || d > maxDate
            }

            className="rounded-xl border border-border/60 [&_button]:h-11 [&_button]:w-11 sm:[&_button]:h-9 sm:[&_button]:w-9 [&_button]:text-sm sm:[&_button]:text-xs focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        <div className="flex-1 w-full">

          {!date && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Select a date to see available times
            </p>
          )}

          {date && loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {date && !loading && availableSlots.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No available slots on this date. Please try another day.
            </p>
          )}

          {date && !loading && availableSlots.length > 0 && (
            <div className="flex flex-col gap-4">

              <p className="text-sm font-medium text-foreground">
                Available times for {format(date, 'EEE d MMM')}
              </p>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {availableSlots.map((slot) => {

                  const timeStr = slot.start.slice(0, 5)
                  const isChosen = chosenTime === timeStr

                  return (
                    <button
                      key={slot.start}
                      onClick={() => setChosenTime(timeStr)}
                      className={cn(
                        'rounded-lg border px-3 py-3 sm:py-2.5 text-sm font-medium transition-all h-12 sm:h-auto outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        isChosen
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border/60 bg-card text-foreground hover:border-primary/40'
                      )}
                      aria-pressed={isChosen}
                      tabIndex={0}
                    >
                      {timeStr}
                    </button>
                  )
                })}
              </div>

            </div>
          )}

          {chosenTime && date && (
            <Button
              onClick={() =>
                onSelect(
                  format(date, 'yyyy-MM-dd'),
                  chosenTime
                )
              }
              className="mt-4 w-full rounded-full focus-visible:ring-2 focus-visible:ring-primary"
            >
              Continue
            </Button>
          )}

        </div>
        </div>
      </details>
    </div>
  )
}
