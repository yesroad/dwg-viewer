export type DrawingLayout = {
  id: string
  name: string
  isModel: boolean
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

// 도면 영역의 왼쪽 위를 원점으로 본 범위(px). 화면에 안 보이는 곳까지 넓게 잡아도 됨
export type Region = { x: number; y: number; width: number; height: number }

// 도면 영역에서 from에 보이던 곳이 to로 가면서 scale배로 커지는 움직임. 자리는 영역의 왼쪽 위부터 px
export type Drag = { from: Point; to: Point; scale: number }

export type OpenErrorReason = 'damaged' | 'connection' | 'unknown'

export type Background = 'dark' | 'light' | 'mono'

// 모형과 배치가 따로 기억하는 배경
export type SpaceBackgrounds = Record<'model' | 'layout', Exclude<Background, 'mono'>>

// 이미지에 담을 범위. 도면 전체 또는 지금 보이는 화면
export type CaptureRange = 'drawing' | 'view'

// 파일에 있지만 화면에 그리지 못한 객체의 종류와 개수
export type UndrawnObject = { label: string; count: number }

export type DrawingInfo = {
  unit: string
  missingXrefs: string[]
  undrawnObjects: UndrawnObject[]
  replacedFonts: string[]
}
