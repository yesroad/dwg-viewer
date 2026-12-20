export type DrawingLayout = {
  id: string
  name: string
}

export type LayoutState = { layouts: DrawingLayout[]; activeId: string }

export type DrawingLayer = {
  name: string
  color: string
  // 꺼짐이나 동결이 아니라 화면에 보이는 상태
  isOn: boolean
  objectCount: number
}

export type Point = { x: number; y: number }

export type Box = { min: Point; max: Point }

export type OpenErrorReason = 'damaged' | 'connection' | 'unknown'

export type Background = 'dark' | 'light' | 'mono'
