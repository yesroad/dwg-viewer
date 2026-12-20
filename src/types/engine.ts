export type DrawingLayout = {
  id: string
  name: string
  isModel: boolean
}

export type LayoutState = { layouts: DrawingLayout[]; activeId: string }

export type Point = { x: number; y: number }

export type OpenErrorReason = 'damaged' | 'connection' | 'unknown'

export type Background = 'dark' | 'light' | 'mono'
