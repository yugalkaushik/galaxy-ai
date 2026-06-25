import { create } from 'zustand'

interface CanvasState {
  isSidebarOpen: boolean
  isNodePickerOpen: boolean
  isLeftSidebarCollapsed: boolean
  bottomToolbarExpanded: boolean
  selectedNodeIds: Set<string>
  miniMapVisible: boolean
  fitView: boolean
  gridVisible: boolean
  toolbarPosition: { x: number; y: number }
  toggleSidebar: () => void
  toggleNodePicker: () => void
  toggleLeftSidebar: () => void
  toggleBottomToolbar: () => void
  selectNode: (id: string) => void
  clearSelection: () => void
  toggleMiniMap: () => void
  toggleGrid: () => void
  triggerFitView: () => void
  setToolbarPosition: (position: { x: number; y: number }) => void
}

export const useCanvasStore = create<CanvasState>()((set) => ({
  isSidebarOpen: false,
  isNodePickerOpen: false,
  isLeftSidebarCollapsed: false,
  bottomToolbarExpanded: true,
  selectedNodeIds: new Set<string>(),
  miniMapVisible: true,
  fitView: false,
  gridVisible: true,
  toolbarPosition: { x: 0, y: 0 },

  toggleSidebar: () => {
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen }))
  },

  toggleGrid: () => {
    set((state) => ({ gridVisible: !state.gridVisible }))
  },

  toggleNodePicker: () => {
    set((state) => ({ isNodePickerOpen: !state.isNodePickerOpen }))
  },

  toggleLeftSidebar: () => {
    set((state) => ({ isLeftSidebarCollapsed: !state.isLeftSidebarCollapsed }))
  },

  toggleBottomToolbar: () => {
    set((state) => ({ bottomToolbarExpanded: !state.bottomToolbarExpanded }))
  },

  selectNode: (id) => {
    set((state) => {
      const next = new Set(state.selectedNodeIds)
      next.add(id)
      return { selectedNodeIds: next }
    })
  },

  clearSelection: () => {
    set({ selectedNodeIds: new Set<string>() })
  },

  toggleMiniMap: () => {
    set((state) => ({ miniMapVisible: !state.miniMapVisible }))
  },

  triggerFitView: () => {
    set({ fitView: true })
    setTimeout(() => set({ fitView: false }), 0)
  },

  setToolbarPosition: (position) => {
    set({ toolbarPosition: position })
  },
}))
