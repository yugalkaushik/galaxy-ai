import type { Metadata, Viewport } from "next"
import { ClerkProvider } from "@clerk/nextjs"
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
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(()=>{var m=window.matchMedia;window.matchMedia=function(q){var r=m.call(window,q);if(q.includes("prefers-color-scheme")){return{...r,matches:false,addEventListener:function(cb){r.addEventListener("change",cb)},removeEventListener:function(cb){r.removeEventListener("change",cb)}}}return r}})()',
          }}
        />
      </head>
      <body
        className="bg-[#fafafa] text-[#111827] antialiased min-h-screen font-sans"
        data-color-scheme="light"
      >
        <ClerkProvider
          appearance={{
            variables: {
              colorPrimary: "#6366f1",
              colorBackground: "#ffffff",
              colorNeutral: "#6b7280",
              colorDanger: "#ef4444",
              colorSuccess: "#22c55e",
              colorWarning: "#f59e0b",
              colorForeground: "#111827",
              colorMutedForeground: "#6b7280",
              colorMuted: "#f9fafb",
              colorInput: "#f9fafb",
              colorInputForeground: "#111827",
              colorBorder: "#e5e7eb",
            },
          } as never}
        >
          <ClientSideConsoleLog />
          {children}
        </ClerkProvider>
      </body>
    </html>
  )
}
