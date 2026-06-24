import type { Metadata } from "next"
import { ClerkProvider } from "@clerk/nextjs"
import { ClientSideConsoleLog } from "@/components/client-side-console-log"
import "./globals.css"

export const metadata: Metadata = {
  title: "NextFlow - LLM Workflow Builder",
  description: "Build and run LLM workflows with a visual canvas",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body className="bg-[#0a0a0b] text-white antialiased min-h-screen">
          <ClientSideConsoleLog />
          {children}
        </body>
      </html>
    </ClerkProvider>
  )
}
