import { NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@clerk/nextjs/server"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@/generated/prisma/client"
import { executeWorkflow } from "@/trigger/workflow-runner"
import type { Node, Edge } from "@xyflow/react"
import type { NodeData } from "@/lib/types"

const executeSchema = z.object({
  workflowId: z.string(),
  nodeIds: z.array(z.string()).optional(),
})

export async function POST(request: Request) {
  const { userId } = await auth()

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const parsed = executeSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      )
    }

    const { workflowId, nodeIds } = parsed.data

    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
    })

    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
    }

    if (workflow.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const workflowNodes = workflow.nodes as unknown as Node<NodeData>[]
    const workflowEdges = workflow.edges as unknown as Edge[]
    const isPartial = nodeIds && nodeIds.length > 0
    const scope = isPartial
      ? nodeIds.length === 1
        ? "single"
        : "partial"
      : "full"

    const targetNodeIds = isPartial
      ? new Set(nodeIds)
      : new Set(workflowNodes.map((n) => n.id))

    const nodesToRun = workflowNodes.filter((n) => targetNodeIds.has(n.id))

    if (nodesToRun.length === 0) {
      return NextResponse.json(
        { error: "No matching nodes found to execute" },
        { status: 400 }
      )
    }

    const run = await prisma.workflowRun.create({
      data: {
        workflowId,
        userId,
        status: "running",
        scope,
        nodeRuns: {
          create: nodesToRun.map((node) => ({
            nodeId: node.id,
            nodeName: node.data.label,
            nodeType: node.data.nodeType,
            status: "running",
            inputs: {} as Prisma.InputJsonValue,
            outputs: {} as Prisma.InputJsonValue,
          })),
        },
      },
      include: { nodeRuns: true },
    })

    await prisma.workflow.update({
      where: { id: workflowId },
      data: { status: "running" },
    })

    executeWorkflow({
      nodes: workflowNodes,
      edges: workflowEdges,
      nodeIds: isPartial ? nodeIds : undefined,
    })
      .then(async (result) => {
        for (const nodeRun of run.nodeRuns) {
          const nodeResult = result.nodeResults.get(nodeRun.nodeId)
          const outputData = nodeResult
            ? (nodeResult as unknown as Prisma.InputJsonValue)
            : ({} as Prisma.InputJsonValue)
          await prisma.nodeRun.update({
            where: { id: nodeRun.id },
            data: {
              status: nodeResult?.success ? "success" : "failed",
              outputs: outputData,
              error: nodeResult?.error,
              endedAt: new Date(),
            },
          })
        }

        const allSuccess = Array.from(result.nodeResults.values()).every(
          (r) => r.success,
        )
        await prisma.workflowRun.update({
          where: { id: run.id },
          data: {
            status: allSuccess ? "success" : "partial",
            endedAt: new Date(),
          },
        })

        const updatedNodes = [...workflowNodes]
        for (const nodeResult of result.nodeResults) {
          const nodeId = nodeResult[0]
          const resultData = nodeResult[1]
          const nodeIdx = updatedNodes.findIndex((n) => n.id === nodeId)
          if (nodeIdx !== -1 && resultData.success) {
            updatedNodes[nodeIdx] = {
              ...updatedNodes[nodeIdx],
              data: {
                ...updatedNodes[nodeIdx].data,
                outputs: resultData.output as Record<string, unknown>,
              },
            }
          }
        }

        await prisma.workflow.update({
          where: { id: workflowId },
          data: {
            status: "idle",
            nodes: updatedNodes as unknown as Prisma.InputJsonValue[],
          },
        })
      })
      .catch(async (err: unknown) => {
        const message = err instanceof Error ? err.message : String(err)
        await prisma.workflowRun.update({
          where: { id: run.id },
          data: {
            status: "failed",
            error: message,
            endedAt: new Date(),
          },
        })
        await prisma.workflow.update({
          where: { id: workflowId },
          data: { status: "failed" },
        })
      })

    return NextResponse.json({ runId: run.id }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
