"use client"

import { useCanvasStore } from "@/stores/canvas-store"

export default function MainContent({ children }: { children: React.ReactNode }) {
  const isCollapsed = useCanvasStore((s) => s.isLeftSidebarCollapsed)

  return (
    <div
      className={`flex-1 min-h-0 transition-all duration-200 ${
        isCollapsed ? "ml-[56px]" : "ml-[280px]"
      }`}
    >
      {children}
    </div>
  )
}
