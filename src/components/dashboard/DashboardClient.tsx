"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Plus, FolderOpen, Pencil, Trash2 } from "lucide-react"

interface WorkflowSummary {
  id: string
  name: string
  status: string
  updatedAt: string
  createdAt: string
}

function relativeTime(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diff = now - date
  const seconds = Math.floor(diff / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (seconds < 60) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

export default function DashboardClient() {
  const router = useRouter()
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchWorkflows = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/workflows")
      if (res.ok) {
        const data = (await res.json()) as WorkflowSummary[]
        setWorkflows(data)
      }
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchWorkflows()
  }, [fetchWorkflows])

  const createWorkflow = useCallback(async () => {
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled Workflow" }),
      })
      if (res.ok) {
        const workflow = (await res.json()) as WorkflowSummary
        router.push(`/workflow/${workflow.id}`)
      }
    } catch {
    }
  }, [router])

  const startRename = useCallback((wf: WorkflowSummary) => {
    setRenamingId(wf.id)
    setRenameValue(wf.name)
  }, [])

  const submitRename = useCallback(
    async (id: string) => {
      if (!renameValue.trim()) return
      try {
        await fetch(`/api/workflows/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: renameValue.trim() }),
        })
        setWorkflows((prev) =>
          prev.map((w) =>
            w.id === id ? { ...w, name: renameValue.trim() } : w,
          ),
        )
      } catch {
      } finally {
        setRenamingId(null)
      }
    },
    [renameValue],
  )

  const deleteWorkflow = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workflows/${id}`, { method: "DELETE" })
      if (res.ok) {
        setWorkflows((prev) => prev.filter((w) => w.id !== id))
      }
    } catch {
    } finally {
      setDeletingId(null)
    }
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0b] p-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-white">Your Workflows</h1>
            <div className="w-32 h-9 bg-[#131316] rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-[#131316] border border-[#2a2a32] rounded-xl p-4 animate-pulse"
              >
                <div className="w-3/4 h-5 bg-[#1a1a20] rounded mb-3" />
                <div className="w-1/2 h-4 bg-[#1a1a20] rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (workflows.length === 0) {
    return (
      <div className="min-h-screen bg-[#0a0a0b] flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#131316] border border-[#2a2a32] flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-8 h-8 text-text-muted" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">
            No workflows yet
          </h2>
          <p className="text-sm text-text-muted mb-6">
            Create your first workflow!
          </p>
          <button
            onClick={createWorkflow}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple hover:bg-purple-dark text-white font-medium rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create New
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Your Workflows</h1>
          <button
            onClick={createWorkflow}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple hover:bg-purple-dark text-white font-medium rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create New
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="bg-[#131316] border border-[#2a2a32] rounded-xl p-4 hover:border-[#333340] transition-colors group cursor-pointer"
              onClick={() => router.push(`/workflow/${wf.id}`)}
            >
              <div className="flex items-start justify-between mb-2">
                {renamingId === wf.id ? (
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") submitRename(wf.id)
                      if (e.key === "Escape") setRenamingId(null)
                    }}
                    onBlur={() => submitRename(wf.id)}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    className="text-base font-semibold text-white bg-[#0a0a0b] border border-[#2a2a35] rounded-md px-2 py-0.5 outline-none focus:border-purple w-full"
                  />
                ) : (
                  <h3 className="text-base font-semibold text-white truncate flex-1">
                    {wf.name}
                  </h3>
                )}
                {wf.status === "running" && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-purple/10 text-purple animate-pulse shrink-0">
                    Running
                  </span>
                )}
              </div>

              <p className="text-xs text-text-muted mb-3">
                Last edited {relativeTime(wf.updatedAt)}
              </p>

              <div
                className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => router.push(`/workflow/${wf.id}`)}
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-text-muted hover:text-white hover:bg-[#252530] transition-colors"
                  title="Open"
                >
                  <FolderOpen className="w-4 h-4" />
                </button>
                <button
                  onClick={() => startRename(wf)}
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-text-muted hover:text-white hover:bg-[#252530] transition-colors"
                  title="Rename"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {deletingId === wf.id ? (
                  <div className="flex items-center gap-1 ml-auto">
                    <span className="text-xs text-text-muted">Delete?</span>
                    <button
                      onClick={() => deleteWorkflow(wf.id)}
                      className="text-xs text-red hover:text-red px-1"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setDeletingId(null)}
                      className="text-xs text-text-muted hover:text-white px-1"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeletingId(wf.id)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg text-text-muted hover:text-red hover:bg-[#252530] transition-colors ml-auto"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
