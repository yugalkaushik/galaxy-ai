import { z } from "zod"

export type NodeType = "request-inputs" | "crop-image" | "gemini" | "response" | "sticky-note"

export type FieldType = "text_field" | "image_field"

export interface FieldConfig {
  id: string
  name: string
  type: FieldType
  value: string
}

export interface CropImageConfig {
  x: number
  y: number
  width: number
  height: number
}

export interface GeminiConfig {
  model: string
  prompt: string
  systemPrompt: string
  temperature: number
  maxTokens: number
}

export type NodeData = {
  label: string
  nodeType: NodeType
  fields?: FieldConfig[]
  cropConfig?: CropImageConfig
  geminiConfig?: GeminiConfig
  inputs?: Record<string, unknown>
  outputs?: Record<string, unknown>
} & Record<string, unknown>

export const fieldConfigSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  type: z.enum(["text_field", "image_field"]),
  value: z.string(),
})

export const cropImageConfigSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  width: z.number().min(0).max(100),
  height: z.number().min(0).max(100),
})

export const geminiConfigSchema = z.object({
  model: z.string(),
  prompt: z.string(),
  systemPrompt: z.string(),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().min(1).max(65536),
})

export const nodeDataSchema = z.object({
  label: z.string(),
  nodeType: z.enum(["request-inputs", "crop-image", "gemini", "response", "sticky-note"]),
  fields: z.array(fieldConfigSchema).optional(),
  cropConfig: cropImageConfigSchema.optional(),
  geminiConfig: geminiConfigSchema.optional(),
  inputs: z.record(z.string(), z.unknown()).optional(),
  outputs: z.record(z.string(), z.unknown()).optional(),
})

export const workflowNodeSchema = z.object({
  id: z.string(),
  type: z.string(),
  position: z.object({ x: z.number(), y: z.number() }),
  data: nodeDataSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  selected: z.boolean().optional(),
  dragging: z.boolean().optional(),
})

export const workflowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  sourceHandle: z.string().optional(),
  targetHandle: z.string().optional(),
  animated: z.boolean().optional(),
})

export const workflowDataSchema = z.object({
  nodes: z.array(workflowNodeSchema),
  edges: z.array(workflowEdgeSchema),
})

export type WorkflowData = z.infer<typeof workflowDataSchema>

export const createWorkflowSchema = z.object({
  name: z.string().min(1).max(255),
  nodes: z.array(workflowNodeSchema).optional(),
  edges: z.array(workflowEdgeSchema).optional(),
})

export const updateWorkflowSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  nodes: z.array(workflowNodeSchema).optional(),
  edges: z.array(workflowEdgeSchema).optional(),
})

export type HandlerType = "text" | "image"

export interface HandleMeta {
  id: string
  type: HandlerType
  label: string
}
