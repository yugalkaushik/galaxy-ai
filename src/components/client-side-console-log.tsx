"use client"

import { useEffect } from "react"

export function ClientSideConsoleLog() {
  useEffect(() => {
    const url =
      process.env.NEXT_PUBLIC_LINKEDIN_URL ||
      "https://linkedin.com/in/your-profile"
    console.log(`[NextFlow] Candidate LinkedIn: ${url}`)
  }, [])

  return null
}
