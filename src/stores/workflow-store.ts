import { create } from 'zustand'
import type { Node, Edge, OnNodesChange, OnEdgesChange, OnConnect } from '@xyflow/react'
import { addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react'
import type { NodeData, FieldConfig, FieldType, CropImageConfig, GeminiConfig, HandleMeta, NodeType, HandlerType } from '@/lib/types'
import { v4 as uuidv4 } from 'uuid'
import { nanoid } from 'nanoid'

interface WorkflowSnapshot {
  nodes: Node<NodeData>[]
  edges: Edge[]
}

interface WorkflowState {
  nodes: Node<NodeData>[]
  edges: Edge[]
  onNodesChange: OnNodesChange
  onEdgesChange: OnEdgesChange
  onConnect: OnConnect
  setNodes: (nodes: Node<NodeData>[]) => void
  setEdges: (edges: Edge[]) => void
  addNode: (type: NodeType, position: { x: number; y: number }) => void
  removeNode: (id: string) => void
  updateNodeData: (id: string, data: Partial<NodeData>) => void
  addField: (nodeId: string, fieldType: FieldType) => void
  removeField: (nodeId: string, fieldId: string) => void
  renameField: (nodeId: string, fieldId: string, newName: string) => void
  updateFieldValue: (nodeId: string, fieldId: string, value: string) => void
  updateCropConfig: (nodeId: string, config: Partial<CropImageConfig>) => void
  updateGeminiConfig: (nodeId: string, config: Partial<GeminiConfig>) => void
  past: WorkflowSnapshot[]
  future: WorkflowSnapshot[]
  pushSnapshot: () => void
  undo: () => void
  redo: () => void
  canUndo: boolean
  canRedo: boolean
  executingNodeIds: Set<string>
  setExecutingNodeId: (id: string, executing: boolean) => void
  isWorkflowRunning: boolean
  selectNodes: (ids: Set<string>) => void
  loadWorkflow: (nodes: Node<NodeData>[], edges: Edge[]) => void
  reset: () => void
  getHandleMeta: (nodeType: NodeType, handleId: string, fields?: FieldConfig[]) => HandleMeta | undefined
}

function fieldTypeToHandlerType(fieldType: FieldType): HandlerType {
  return fieldType === 'text_field' ? 'text' : 'image'
}

function defaultDataForType(type: NodeType): NodeData {
  switch (type) {
    case 'request-inputs':
      return {
        label: 'Request Inputs',
        nodeType: 'request-inputs',
        fields: [
          { id: nanoid(), name: 'prompt', type: 'text_field', value: '' },
          { id: nanoid(), name: 'image', type: 'image_field', value: '' },
        ],
      }
    case 'crop-image':
      return {
        label: 'Crop Image',
        nodeType: 'crop-image',
        cropConfig: { x: 0, y: 0, width: 100, height: 100 },
      }
    case 'gemini':
      return {
        label: 'Gemini 3.1 Pro',
        nodeType: 'gemini',
        geminiConfig: {
          model: 'gemini-2.5-pro',
          prompt: '',
          systemPrompt: '',
          temperature: 0.7,
          maxTokens: 4096,
        },
      }
    case 'response':
      return {
        label: 'Response',
        nodeType: 'response',
      }
    case 'sticky-note':
      return {
        label: 'Sticky Note',
        nodeType: 'sticky-note',
        content: '',
      }
  }
}

const HANDLE_META_MAP: Record<NodeType, HandleMeta[]> = {
  'request-inputs': [],
  'crop-image': [
    { id: 'input-image', type: 'image', label: 'Input Image' },
    { id: 'x', type: 'text', label: 'X' },
    { id: 'y', type: 'text', label: 'Y' },
    { id: 'width', type: 'text', label: 'Width' },
    { id: 'height', type: 'text', label: 'Height' },
    { id: 'output-image', type: 'image', label: 'Output Image' },
  ],
  'gemini': [
    { id: 'prompt', type: 'text', label: 'Prompt' },
    { id: 'system-prompt', type: 'text', label: 'System Prompt' },
    { id: 'image-vision', type: 'image', label: 'Image Vision' },
    { id: 'video', type: 'text', label: 'Video' },
    { id: 'audio', type: 'text', label: 'Audio' },
    { id: 'file', type: 'text', label: 'File' },
    { id: 'response', type: 'text', label: 'Response' },
  ],
  'response': [
    { id: 'result', type: 'text', label: 'Result' },
  ],
  'sticky-note': [],
}

function getHandleMeta(nodeType: NodeType, handleId: string, fields?: FieldConfig[]): HandleMeta | undefined {
  if (nodeType === 'request-inputs' && fields) {
    const field = fields.find((f) => f.id === handleId)
    if (field) {
      return { id: field.id, type: fieldTypeToHandlerType(field.type), label: field.name }
    }
    return undefined
  }

  const metas = HANDLE_META_MAP[nodeType]
  return metas.find((m) => m.id === handleId)
}

function getHandleType(nodes: Node<NodeData>[], nodeId: string, handleId: string | null | undefined): HandlerType | undefined {
  if (!nodeId || !handleId) return undefined
  const node = nodes.find((n) => n.id === nodeId)
  if (!node) return undefined
  const meta = getHandleMeta(node.data.nodeType, handleId, node.data.fields)
  return meta?.type
}

function wouldCreateCycle(
  edges: Edge[],
  sourceNodeId: string,
  targetNodeId: string,
): boolean {
  const adjacency = new Map<string, string[]>()
  for (const edge of edges) {
    const neighbors = adjacency.get(edge.source) ?? []
    neighbors.push(edge.target)
    adjacency.set(edge.source, neighbors)
  }
  const visited = new Set<string>()
  const stack = [targetNodeId]
  while (stack.length > 0) {
    const current = stack.pop()!
    if (current === sourceNodeId) return true
    if (visited.has(current)) continue
    visited.add(current)
    for (const neighbor of adjacency.get(current) ?? []) {
      stack.push(neighbor)
    }
  }
  return false
}

export const useWorkflowStore = create<WorkflowState>()((set, get) => ({
  nodes: [],
  edges: [],
  past: [],
  future: [],
  canUndo: false,
  canRedo: false,
  executingNodeIds: new Set<string>(),
  isWorkflowRunning: false,

  onNodesChange: (changes) => {
    const hasPositionChange = changes.some(
      (c) => c.type === "position" && !("dragging" in c && c.dragging === false),
    )
    const hasRemove = changes.some((c) => c.type === "remove")
    const shouldSnapshot = hasPositionChange || hasRemove

    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes) as Node<NodeData>[],
      ...(shouldSnapshot
        ? {
            past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
            future: [],
            canUndo: true,
            canRedo: false,
          }
        : {}),
    }))
  },

  onEdgesChange: (changes) => {
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
    }))
  },

  onConnect: (connection) => {
    const { nodes, edges } = get()
    const targetNode = nodes.find((n) => n.id === connection.target)
    const sourceType = getHandleType(nodes, connection.source, connection.sourceHandle)
    const targetType = getHandleType(nodes, connection.target, connection.targetHandle)

    if (!sourceType || !targetType) {
      return
    }

    if (targetNode?.data.nodeType !== 'response' && sourceType !== targetType) {
      return
    }

    if (connection.source === connection.target) {
      return
    }

    if (edges.some((e) => e.source === connection.source && e.target === connection.target && e.sourceHandle === connection.sourceHandle && e.targetHandle === connection.targetHandle)) {
      return
    }

    if (wouldCreateCycle(edges, connection.source, connection.target)) {
      return
    }

    set((state) => ({
      edges: addEdge({ ...connection, id: uuidv4() }, state.edges),
    }))
  },

  setNodes: (nodes) => set({ nodes }),

  setEdges: (edges) => set({ edges }),

  addNode: (type, position) => {
    const id = uuidv4()
    const newNode: Node<NodeData> = {
      id,
      type,
      position,
      data: defaultDataForType(type),
    }
    set((state) => ({
      nodes: [...state.nodes, newNode],
      past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
      future: [],
      canUndo: true,
      canRedo: false,
    }))
  },

  removeNode: (id) => {
    const node = get().nodes.find((n) => n.id === id)
    if (!node || node.data.nodeType === 'request-inputs' || node.data.nodeType === 'response') {
      return
    }
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
      future: [],
      canUndo: true,
      canRedo: false,
    }))
  },

  updateNodeData: (id, data) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...data } } : n,
      ),
    }))
  },

  addField: (nodeId, fieldType) => {
    set((state) => {
      const nodes = state.nodes.map((n) => {
        if (n.id !== nodeId || n.data.nodeType !== 'request-inputs') return n
        const fields = n.data.fields ?? []
        const newField: FieldConfig = {
          id: nanoid(),
          name: `field_${fields.length + 1}`,
          type: fieldType,
          value: '',
        }
        return { ...n, data: { ...n.data, fields: [...fields, newField] } }
      })
      return {
        nodes,
        past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
        future: [],
        canUndo: true,
        canRedo: false,
      }
    })
  },

  removeField: (nodeId, fieldId) => {
    set((state) => {
      const nodes = state.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.fields) return n
        return { ...n, data: { ...n.data, fields: n.data.fields.filter((f) => f.id !== fieldId) } }
      })
      const edges = state.edges.filter((e) => !(e.source === nodeId && e.sourceHandle === fieldId))
      return {
        nodes,
        edges,
        past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
        future: [],
        canUndo: true,
        canRedo: false,
      }
    })
  },

  renameField: (nodeId, fieldId, newName) => {
    set((state) => {
      const nodes = state.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.fields) return n
        return {
          ...n,
          data: {
            ...n.data,
            fields: n.data.fields.map((f) =>
              f.id === fieldId ? { ...f, name: newName } : f,
            ),
          },
        }
      })
      return {
        nodes,
        past: [...state.past, { nodes: structuredClone(state.nodes), edges: structuredClone(state.edges) }],
        future: [],
        canUndo: true,
        canRedo: false,
      }
    })
  },

  updateFieldValue: (nodeId, fieldId, value) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId || !n.data.fields) return n
        return {
          ...n,
          data: {
            ...n.data,
            fields: n.data.fields.map((f) =>
              f.id === fieldId ? { ...f, value } : f,
            ),
          },
        }
      }),
    }))
  },

  updateCropConfig: (nodeId, config) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId || n.data.nodeType !== 'crop-image') return n
        return {
          ...n,
          data: {
            ...n.data,
            cropConfig: { ...n.data.cropConfig!, ...config },
          },
        }
      }),
    }))
  },

  updateGeminiConfig: (nodeId, config) => {
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId || n.data.nodeType !== 'gemini') return n
        return {
          ...n,
          data: {
            ...n.data,
            geminiConfig: { ...n.data.geminiConfig!, ...config },
          },
        }
      }),
    }))
  },

  pushSnapshot: () => {
    const { nodes, edges } = get()
    set((state) => ({
      past: [...state.past, { nodes: structuredClone(nodes), edges: structuredClone(edges) }],
      future: [],
      canUndo: true,
      canRedo: false,
    }))
  },

  undo: () => {
    const { past, nodes, edges } = get()
    if (past.length === 0) return
    const previous = past[past.length - 1]
    set({
      past: past.slice(0, -1),
      future: [...get().future, { nodes: structuredClone(nodes), edges: structuredClone(edges) }],
      nodes: previous.nodes,
      edges: previous.edges,
      canUndo: past.length > 1,
      canRedo: true,
    })
  },

  redo: () => {
    const { future, nodes, edges } = get()
    if (future.length === 0) return
    const next = future[future.length - 1]
    set({
      future: future.slice(0, -1),
      past: [...get().past, { nodes: structuredClone(nodes), edges: structuredClone(edges) }],
      nodes: next.nodes,
      edges: next.edges,
      canUndo: true,
      canRedo: future.length > 1,
    })
  },

  setExecutingNodeId: (id, executing) => {
    set((state) => {
      const next = new Set(state.executingNodeIds)
      if (executing) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return {
        executingNodeIds: next,
        isWorkflowRunning: next.size > 0,
      }
    })
  },

  selectNodes: (ids) => {
    set((state) => ({
      nodes: state.nodes.map((n) => ({
        ...n,
        selected: ids.has(n.id),
      })),
    }))
  },

  loadWorkflow: (nodes, edges) => {
    set({
      nodes,
      edges,
      past: [],
      future: [],
      canUndo: false,
      canRedo: false,
    })
  },

  reset: () => {
    set({
      nodes: [],
      edges: [],
      past: [],
      future: [],
      canUndo: false,
      canRedo: false,
      executingNodeIds: new Set<string>(),
      isWorkflowRunning: false,
    })
  },

  getHandleMeta: (nodeType, handleId, fields) => getHandleMeta(nodeType, handleId, fields),
}))
