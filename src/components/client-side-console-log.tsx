"use client"

import { useEffect } from "react"

export function ClientSideConsoleLog() {
  useEffect(() => {
    console.log("[NextFlow] Candidate LinkedIn: YOUR_LINKEDIN_URL_HERE")
  }, [])

  return null
}
