import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

export default async function NewWorkflowPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name: "Untitled Workflow",
      nodes: [
        {
          id: "request-inputs",
          type: "request-inputs",
          position: { x: 100, y: 100 },
          data: {
            label: "Request Inputs",
            nodeType: "request-inputs",
            fields: [
              { id: "field_1", name: "prompt", type: "text_field", value: "" },
              { id: "field_2", name: "image", type: "image_field", value: "" },
            ],
          },
        },
        {
          id: "response",
          type: "response",
          position: { x: 700, y: 100 },
          data: {
            label: "Response",
            nodeType: "response",
          },
        },
      ],
      edges: [],
    },
  })

  redirect(`/workflow/${workflow.id}`)
}
