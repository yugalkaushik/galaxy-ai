import { NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@clerk/nextjs/server"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@/generated/prisma/client"

const nodeRunEntrySchema = z.object({
  nodeId: z.string(),
  nodeName: z.string(),
  nodeType: z.string(),
  status: z.string().default("pending"),
  inputs: z.record(z.string(), z.unknown()).optional(),
  outputs: z.record(z.string(), z.unknown()).optional(),
  error: z.string().optional(),
})

const createHistorySchema = z.object({
  workflowId: z.string(),
  nodeRuns: z.array(nodeRunEntrySchema),
  scope: z.string().optional(),
})

const getHistoryQuerySchema = z.object({
  workflowId: z.string().uuid(),
})

export async function GET(request: Request) {
  const { userId } = await auth()

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const query = getHistoryQuerySchema.safeParse({
    workflowId: searchParams.get("workflowId"),
  })

  if (!query.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: query.error.issues },
      { status: 400 }
    )
  }

  const { workflowId } = query.data

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
  })

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
  }

  if (workflow.userId !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const runs = await prisma.workflowRun.findMany({
    where: { workflowId },
    include: { nodeRuns: true },
    orderBy: { startedAt: "desc" },
  })

  return NextResponse.json(runs)
}

export async function POST(request: Request) {
  const { userId } = await auth()

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const parsed = createHistorySchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    )
  }

  const { workflowId, nodeRuns, scope } = parsed.data

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
  })

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
  }

  if (workflow.userId !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const run = await prisma.workflowRun.create({
    data: {
      workflowId,
      userId,
      status: "pending",
      scope: scope ?? "manual",
      nodeRuns: {
        create: nodeRuns.map((nr) => ({
          nodeId: nr.nodeId,
          nodeName: nr.nodeName,
          nodeType: nr.nodeType,
          status: nr.status,
          inputs: (nr.inputs ?? {}) as Prisma.InputJsonValue,
          outputs: (nr.outputs ?? {}) as Prisma.InputJsonValue,
          error: nr.error,
        })),
      },
    },
    include: { nodeRuns: true },
  })

  return NextResponse.json(run, { status: 201 })
}
