import type { Node, Edge } from "@xyflow/react"
import type { NodeData } from "@/lib/types"
import { task } from "@trigger.dev/sdk/v3"
import { runCropImageTask } from "./crop-image-task"
import { runGeminiTask } from "./gemini-task"

export interface WorkflowRunInput {
  nodes: Node[]
  edges: Edge[]
  nodeIds?: string[]
}

export interface WorkflowRunOutput {
  nodeResults: Map<string, { success: boolean; output: unknown; error?: string }>
}

interface ExecutionNode {
  id: string
  node: Node<NodeData>
  dependencies: string[]
  dependents: string[]
  result?: unknown
  error?: string
}

async function executeNode(
  node: Node<NodeData>,
  inputs: Map<string, unknown>,
): Promise<unknown> {
  switch (node.data.nodeType) {
    case "request-inputs": {
      const fields = node.data.fields ?? []
      const result: Record<string, string> = {}
      for (const field of fields) {
        const inputKey = `${node.id}:${field.id}`
        result[field.id] = (inputs.get(inputKey) as string) || field.value
      }
      return result
    }

    case "crop-image": {
      const imageUrl = inputs.get(`${node.id}:input-image`) as string
      if (!imageUrl) throw new Error("Input image is required")
      return runCropImageTask({
        imageUrl,
        x: node.data.cropConfig?.x ?? 0,
        y: node.data.cropConfig?.y ?? 0,
        width: node.data.cropConfig?.width ?? 100,
        height: node.data.cropConfig?.height ?? 100,
      })
    }

    case "gemini": {
      const prompt = inputs.get(`${node.id}:prompt`) as string
      if (!prompt) throw new Error("Prompt is required")
      const imageInputs = inputs.get(`${node.id}:image-vision`)
      const images = Array.isArray(imageInputs)
        ? imageInputs.map(
            (i: { croppedImageUrl?: string }) =>
              i.croppedImageUrl || (i as string),
          )
        : imageInputs
          ? [imageInputs as string]
          : []
      return runGeminiTask({
        model: node.data.geminiConfig?.model ?? "gemini-2.5-pro",
        prompt,
        systemPrompt:
          (inputs.get(`${node.id}:system-prompt`) as string) ||
          node.data.geminiConfig?.systemPrompt ||
          "",
        temperature: node.data.geminiConfig?.temperature ?? 0.7,
        maxTokens: node.data.geminiConfig?.maxTokens ?? 4096,
        images,
      })
    }

    case "response": {
      return inputs.get(`${node.id}:result`)
    }

    default:
      return null
  }
}

async function executeWorkflow(
  input: WorkflowRunInput,
): Promise<WorkflowRunOutput> {
  const nodeMap = new Map<string, ExecutionNode>()
  const targetIds = new Set(input.nodeIds)

  for (const n of input.nodes) {
    if (input.nodeIds && !targetIds.has(n.id)) continue
    nodeMap.set(n.id, {
      id: n.id,
      node: n as Node<NodeData>,
      dependencies: [],
      dependents: [],
    })
  }

  for (const edge of input.edges) {
    const source = nodeMap.get(edge.source)
    const target = nodeMap.get(edge.target)
    if (source && target) {
      source.dependents.push(target.id)
      target.dependencies.push(source.id)
    }
  }

  const completed = new Map<string, unknown>()
  const nodeResults = new Map<
    string,
    { success: boolean; output: unknown; error?: string }
  >()

  const inDegree = new Map<string, number>()
  for (const [id, execNode] of nodeMap) {
    inDegree.set(
      id,
      execNode.dependencies.filter((d) => nodeMap.has(d)).length,
    )
  }

  while (inDegree.size > 0) {
    const ready = [...inDegree.entries()].filter(([, deg]) => deg === 0)
    if (ready.length === 0) throw new Error("DAG cycle detected")

    const batch = ready.map(async ([id]) => {
      inDegree.delete(id)
      const execNode = nodeMap.get(id)!

      const inputs = new Map<string, unknown>()
      for (const depId of execNode.dependencies) {
        const depResult = completed.get(depId)
        if (depResult) {
          inputs.set(`${id}:${depId}`, depResult)
        }
      }

      for (const edge of input.edges) {
        if (edge.target === id && edge.targetHandle) {
          const sourceResult = completed.get(edge.source)
          if (sourceResult) {
            inputs.set(`${id}:${edge.targetHandle}`, sourceResult)
          }
        }
      }

      try {
        const output = await executeNode(execNode.node, inputs)
        completed.set(id, output)
        nodeResults.set(id, { success: true, output })
      } catch (error) {
        nodeResults.set(id, {
          success: false,
          output: null,
          error: error instanceof Error ? error.message : String(error),
        })
      }

      for (const depId of execNode.dependents) {
        const current = inDegree.get(depId)
        if (current !== undefined) {
          inDegree.set(depId, current - 1)
        }
      }
    })

    await Promise.all(batch)
  }

  return { nodeResults }
}

export const runWorkflow = task({
  id: "run-workflow",
  run: executeWorkflow,
})

export { executeWorkflow }
