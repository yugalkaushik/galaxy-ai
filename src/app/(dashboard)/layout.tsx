import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import LeftSidebar from "@/components/canvas/LeftSidebar"
import MainContent from "@/components/canvas/MainContent"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  return (
    <div className="flex h-screen bg-[#fafafa]">
      <LeftSidebar />
      <MainContent>{children}</MainContent>
    </div>
  )
}
