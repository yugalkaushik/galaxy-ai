import type { Metadata, Viewport } from "next"
import { ClerkProvider } from "@clerk/nextjs"
import { ui } from "@clerk/ui"
import ForceLightMode from "@/components/ForceLightMode"
import { ClientSideConsoleLog } from "@/components/client-side-console-log"
import "./globals.css"

export const metadata: Metadata = {
  title: "NextFlow - LLM Workflow Builder",
  description: "Build and run LLM workflows with a visual canvas",
}

export const viewport: Viewport = {
  colorScheme: "light",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <body className="bg-[#fafafa] text-[#111827] antialiased min-h-screen font-sans">
        <ClerkProvider
          ui={ui}
          appearance={{
            theme: "simple",
            variables: {
              colorPrimary: "#6366f1",
              colorForeground: "#111827",
              colorMutedForeground: "#6b7280",
              colorBackground: "#ffffff",
              colorInput: "#f9fafb",
              colorInputForeground: "#111827",
              colorBorder: "#e5e7eb",
            },
            elements: {
              card: "shadow-sm border border-[#e5e7eb]",
              formButtonPrimary:
                "bg-[#6366f1] hover:bg-[#4f46e5] text-sm font-semibold",
              socialButtonsBlockButton:
                "border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6]",
              footerActionLink: "text-[#6366f1] hover:text-[#4f46e5]",
            },
          }}
        >
          <ForceLightMode />
          <ClientSideConsoleLog />
          {children}
        </ClerkProvider>
      </body>
    </html>
  )
}
