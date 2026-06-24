import { create } from 'zustand'

interface NodeRunEntry {
  id: string
  nodeId: string
  nodeName: string
  nodeType: string
  status: 'success' | 'failed' | 'running'
  inputs: Record<string, unknown>
  outputs: Record<string, unknown>
  startedAt: string
  endedAt?: string
  duration?: number
  error?: string
}

interface RunEntry {
  id: string
  workflowId: string
  status: 'success' | 'failed' | 'partial'
  scope: 'full' | 'partial' | 'single'
  startedAt: string
  endedAt?: string
  duration?: number
  nodeRuns: NodeRunEntry[]
  expanded: boolean
}

interface HistoryState {
  runs: RunEntry[]
  loading: boolean
  fetchRuns: (workflowId: string) => Promise<void>
  toggleExpand: (runId: string) => void
  addRun: (run: RunEntry) => void
  updateNodeRun: (runId: string, nodeId: string, data: Partial<NodeRunEntry>) => void
}

export const useHistoryStore = create<HistoryState>()((set) => ({
  runs: [],
  loading: false,

  fetchRuns: async (workflowId) => {
    set({ loading: true })
    try {
      const res = await fetch(`/api/history?workflowId=${encodeURIComponent(workflowId)}`)
      if (!res.ok) throw new Error('Failed to fetch runs')
      const data = (await res.json()) as RunEntry[]
      set({ runs: data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  toggleExpand: (runId) => {
    set((state) => ({
      runs: state.runs.map((r) =>
        r.id === runId ? { ...r, expanded: !r.expanded } : r,
      ),
    }))
  },

  addRun: (run) => {
    set((state) => ({
      runs: [run, ...state.runs],
    }))
  },

  updateNodeRun: (runId, nodeId, data) => {
    set((state) => ({
      runs: state.runs.map((r) => {
        if (r.id !== runId) return r
        return {
          ...r,
          nodeRuns: r.nodeRuns.map((nr) =>
            nr.nodeId === nodeId ? { ...nr, ...data } : nr,
          ),
        }
      }),
    }))
  },
}))
