import { SignUp } from "@clerk/nextjs"

export default function SignUpPage() {
  return (
    <SignUp
      forceRedirectUrl="/dashboard"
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
          card: "shadow-sm",
          formButtonPrimary:
            "bg-[#6366f1] hover:bg-[#4f46e5] text-sm font-semibold tracking-wide",
          socialButtonsBlockButton:
            "border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6]",
          footerActionLink: "text-[#6366f1] hover:text-[#4f46e5]",
        },
      }}
    />
  )
}
