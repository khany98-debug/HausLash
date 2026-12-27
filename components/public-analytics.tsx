"use client"

import { Analytics } from "@vercel/analytics/next"

const publicPages = new Set(["/", "/services", "/about", "/contact", "/aftercare", "/reviews", "/book", "/policies", "/terms", "/privacy", "/cookies"])

export function PublicAnalytics() {
  return <Analytics beforeSend={event => {
    try {
      const url = new URL(event.url, "https://hauslash.co.uk")
      if (!publicPages.has(url.pathname)) return null
      url.search = ""
      url.hash = ""
      return { ...event, url: url.toString() }
    } catch {
      return null
    }
  }} />
}
