import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { UserButton } from "@clerk/nextjs"
import Link from "next/link"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0b]">
      <nav className="flex items-center justify-between px-6 py-3 border-b border-[#2a2a32] bg-[#0a0a0b] shrink-0">
        <div className="flex items-center gap-6">
          <Link
            href="/dashboard"
            className="text-lg font-bold bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent"
          >
            NextFlow
          </Link>
          <Link
            href="/dashboard"
            className="text-sm text-zinc-400 hover:text-white transition-colors"
          >
            Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <UserButton
            appearance={{
              elements: {
                userButtonAvatarBox: "w-8 h-8",
              },
            }}
          />
        </div>
      </nav>
      <main className="flex-1 min-h-0">
        {children}
      </main>
    </div>
  )
}
