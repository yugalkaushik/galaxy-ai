"use client"

import { useState } from "react"
import { UserButton, useUser } from "@clerk/nextjs"
import { useCanvasStore } from "@/stores/canvas-store"
import {
  Plus,
  Search,
  MessageSquareMore,
  FolderOpen,
  Library,
  Workflow,
  Boxes,
  BookOpen,
  Settings,
  Gift,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"

interface NavItem {
  label: string
  icon: React.ReactNode
  active?: boolean
}

const topItems: NavItem[] = [
  { label: "New task", icon: <Plus className="w-4 h-4" /> },
  { label: "Search Task", icon: <Search className="w-4 h-4" /> },
  { label: "Task", icon: <MessageSquareMore className="w-4 h-4" /> },
  { label: "Projects", icon: <FolderOpen className="w-4 h-4" /> },
  { label: "Library", icon: <Library className="w-4 h-4" /> },
]

const bottomItems: NavItem[] = [
  { label: "Tools", icon: <Boxes className="w-4 h-4" /> },
  { label: "API / MCP", icon: <BookOpen className="w-4 h-4" /> },
]

function SidebarNavItem({
  label,
  icon,
  active = false,
  collapsed = false,
}: NavItem & { collapsed: boolean }) {
  return (
    <button
      className={`w-full text-left py-2.5 rounded-md text-sm transition-colors flex items-center gap-2.5 ${
        active
          ? "bg-[#f3f4f6] text-[#111827] font-semibold"
          : "text-[#111827] hover:bg-[#e5e7eb]"
      } ${collapsed ? "justify-center px-1" : "px-3"}`}
      title={collapsed ? label : undefined}
    >
      <span className="shrink-0">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </button>
  )
}

export default function LeftSidebar() {
  const storeCollapsed = useCanvasStore((s) => s.isLeftSidebarCollapsed)
  const [collapsed, setCollapsed] = useState(storeCollapsed)
  const toggleStore = useCanvasStore((s) => s.toggleLeftSidebar)
  const [settingsCollapsed, setSettingsCollapsed] = useState(false)
  const { user } = useUser()

  const handleToggle = () => {
    setCollapsed(!collapsed)
    toggleStore()
  }

  return (
    <div
      className={`fixed left-0 top-0 h-screen bg-[#f3f4f6] border-r border-[#e5e7eb] flex flex-col shrink-0 transition-all duration-200 z-30 ${
        collapsed ? "w-[56px]" : "w-[280px]"
      }`}
    >
      <div className={`flex items-center pt-4 pb-1 ${collapsed ? "justify-center px-1" : "justify-end px-3"}`}>
        <button
          onClick={handleToggle}
          className="w-8 h-8 rounded-md flex items-center justify-center text-[#111827] hover:bg-[#e5e7eb] transition-colors shrink-0 cursor-pointer"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="px-1.5 flex flex-col gap-0.5 mt-1">
        {topItems.map((item) => (
          <SidebarNavItem
            key={item.label}
            label={item.label}
            icon={item.icon}
            active={item.active}
            collapsed={collapsed}
          />
        ))}
      </nav>

      <nav className="px-1.5 flex flex-col gap-0.5">
        <SidebarNavItem
          label="Flow"
          icon={<Workflow className="w-4 h-4" />}
          collapsed={collapsed}
        />

        {bottomItems.map((item) => (
          <SidebarNavItem
            key={item.label}
            label={item.label}
            icon={item.icon}
            collapsed={collapsed}
          />
        ))}
      </nav>

      <div className="flex-1" />

      {!collapsed && (
        <div className="px-2 pb-2 flex flex-col">
          {!settingsCollapsed && (
            <div className="flex flex-col gap-2">
              <button className="w-full h-8 rounded-full bg-white border border-[#e5e7eb] text-xs text-[#111827] flex items-center justify-center gap-1.5 hover:bg-[#e5e7eb] transition-colors">
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>

              <button className="w-full h-9 rounded-full bg-[#6366f1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#4f46e5] transition-colors">
                <Gift className="w-3.5 h-3.5" />
                <span>Claim Offer</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setSettingsCollapsed(!settingsCollapsed)}
            className="flex items-center justify-center w-full py-0.5 mt-1 text-[#9ca3af] hover:text-[#111827] transition-colors cursor-pointer"
          >
            {settingsCollapsed ? (
              <ChevronDown className="w-4 h-4 rotate-180" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          <div className="w-full h-px bg-[#e5e7eb] my-1" />

          <div className="flex items-center gap-2.5 px-1 pb-2 justify-center">
            <UserButton
              appearance={{
                elements: { userButtonAvatarBox: "w-9 h-9" },
              }}
            />
            <span className="text-sm text-[#111827]">
              {user?.fullName ?? user?.username ?? "User"}
            </span>
          </div>
        </div>
      )}

      {collapsed && (
        <div className="pb-4 flex justify-center">
          <UserButton
            appearance={{
              elements: { userButtonAvatarBox: "w-8 h-8" },
            }}
          />
        </div>
      )}
    </div>
  )
}
