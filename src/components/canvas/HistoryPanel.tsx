"use client"

import { useEffect } from "react"
import { X, ChevronRight, ChevronDown, Circle } from "lucide-react"
import { useHistoryStore } from "@/stores/history-store"

interface HistoryPanelProps {
  workflowId: string
  isOpen: boolean
  onClose: () => void
}

function statusColor(status: string): string {
  switch (status) {
    case "success":
      return "#22c55e"
    case "failed":
      return "#ef4444"
    case "partial":
      return "#eab308"
    case "running":
    case "pending":
      return "#a855f7"
    default:
      return "#6b7280"
  }
}

function statusBg(status: string): string {
  switch (status) {
    case "success":
      return "bg-[rgba(34,197,94,0.1)]"
    case "failed":
      return "bg-[rgba(239,68,68,0.1)]"
    case "partial":
      return "bg-[rgba(234,179,8,0.1)]"
    case "running":
    case "pending":
      return "bg-[rgba(168,85,247,0.1)]"
    default:
      return "bg-[rgba(107,114,128,0.1)]"
  }
}

function statusTextColor(status: string): string {
  switch (status) {
    case "success":
      return "text-[#22c55e]"
    case "failed":
      return "text-[#ef4444]"
    case "partial":
      return "text-[#eab308]"
    case "running":
    case "pending":
      return "text-[#a855f7]"
    default:
      return "text-text-muted"
  }
}

function formatDuration(ms: number | undefined): string {
  if (ms == null) return ""
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
}

function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function HistoryPanel({
  workflowId,
  isOpen,
  onClose,
}: HistoryPanelProps) {
  const runs = useHistoryStore((s) => s.runs)
  const loading = useHistoryStore((s) => s.loading)
  const fetchRuns = useHistoryStore((s) => s.fetchRuns)
  const toggleExpand = useHistoryStore((s) => s.toggleExpand)

  useEffect(() => {
    if (isOpen) {
      fetchRuns(workflowId)
    }
  }, [isOpen, workflowId, fetchRuns])

  if (!isOpen) return null

  return (
    <div className="w-[320px] shrink-0 border-l border-[#2a2a32] bg-[#0a0a0b] flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a32] shrink-0">
        <h2 className="text-sm font-semibold text-white">History</h2>
        <button
          onClick={onClose}
          className="flex items-center justify-center w-7 h-7 rounded-lg text-text-muted hover:text-white hover:bg-[#252530] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <div className="w-4 h-4 border-2 border-text-muted border-t-transparent rounded-full animate-spin" />
              Loading runs...
            </div>
          </div>
        )}

        {!loading && runs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#131316] border border-[#2a2a32] flex items-center justify-center mb-3">
              <Circle className="w-6 h-6 text-text-muted" />
            </div>
            <p className="text-sm text-text-muted">
              No runs yet. Execute the workflow to see history.
            </p>
          </div>
        )}

        {!loading &&
          runs.map((run, index) => (
            <div key={run.id} className="border-b border-[#2a2a32]">
              <button
                onClick={() => toggleExpand(run.id)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#131316] transition-colors text-left"
              >
                {run.expanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-white font-medium truncate">
                      Run #{runs.length - index}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${statusBg(run.status)} ${statusTextColor(run.status)}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          (run.status as string) === "running" ? "animate-pulse" : ""
                        }`}
                        style={{
                          backgroundColor: statusColor(run.status),
                          boxShadow:
                            (run.status as string) === "running"
                              ? `0 0 8px ${statusColor(run.status)}`
                              : undefined,
                        }}
                      />
                      {run.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-text-muted">
                      {formatTimestamp(run.startedAt)}
                    </span>
                    {run.duration != null && (
                      <span className="text-xs text-text-muted">
                        {formatDuration(run.duration)}
                      </span>
                    )}
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded ${
                        run.scope === "full"
                          ? "bg-[rgba(34,197,94,0.1)] text-[#22c55e]"
                          : run.scope === "partial"
                            ? "bg-[rgba(234,179,8,0.1)] text-[#eab308]"
                            : "bg-[rgba(234,179,8,0.1)] text-[#eab308]"
                      }`}
                    >
                      {run.scope}
                    </span>
                  </div>
                </div>
              </button>

              {run.expanded && (
                <div className="border-t border-[#2a2a32]">
                  {run.nodeRuns.map((nodeRun) => (
                    <div
                      key={nodeRun.id}
                      className="flex flex-col gap-1 px-4 py-2.5 pl-10 border-b border-[#1f1f26] last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            nodeRun.status === "running" ? "animate-pulse" : ""
                          }`}
                          style={{
                            backgroundColor: statusColor(nodeRun.status),
                            boxShadow:
                              nodeRun.status === "running"
                                ? `0 0 6px ${statusColor(nodeRun.status)}`
                                : undefined,
                          }}
                        />
                        <span className="text-xs text-white font-medium">
                          {nodeRun.nodeName}
                        </span>
                        <span className="text-xs text-text-muted">
                          {nodeRun.nodeType}
                        </span>
                        {nodeRun.duration != null && (
                          <span className="text-xs text-text-muted ml-auto">
                            {formatDuration(nodeRun.duration)}
                          </span>
                        )}
                      </div>

                      {nodeRun.status === "failed" && nodeRun.error && (
                        <p className="text-xs text-[#ef4444] mt-1 pl-3.5 line-clamp-2">
                          {nodeRun.error}
                        </p>
                      )}

                      {Object.keys(nodeRun.inputs).length > 0 && (
                        <div className="text-xs text-text-muted mt-1 pl-3.5 truncate">
                          <span className="text-[#6b7280]">in: </span>
                          {JSON.stringify(nodeRun.inputs)}
                        </div>
                      )}

                      {Object.keys(nodeRun.outputs).length > 0 && (
                        <div className="text-xs text-text-muted mt-0.5 pl-3.5 truncate">
                          <span className="text-[#6b7280]">out: </span>
                          {JSON.stringify(nodeRun.outputs)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  )
}
