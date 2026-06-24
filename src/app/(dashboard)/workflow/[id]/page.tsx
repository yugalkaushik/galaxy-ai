import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import WorkflowCanvasPage from "@/components/canvas/WorkflowCanvasPage"

export default async function WorkflowPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  const { id } = await params

  return <WorkflowCanvasPage workflowId={id} />
}
