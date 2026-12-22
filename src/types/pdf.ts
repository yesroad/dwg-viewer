import type { Point, Region } from './engine'

export type Size = { width: number; height: number }

// 쪽의 왼쪽 위가 화면에서 놓인 자리(px)와, 쪽의 1pt가 화면에서 차지하는 px
export type PageView = Point & { scale: number }

// PDF가 나눠 적은 글자 한 조각. 자리는 쪽의 왼쪽 위를 원점으로 본 pt
export type TextPiece = {
  text: string
  // 글자가 놓인 줄의 시작
  start: Point
  // 글자가 이어지는 방향(라디안). 가로로 쓴 글자는 0
  angle: number
  width: number
  height: number
}

// 한 줄로 이어 읽는 글자
export type TextLine = { text: string; region: Region; letterHeight: number }

export type PdfTextLine = TextLine & {
  id: string
  pageNumber: number
  // 공백과 대소문자를 지운, 찾을 때 견주는 글자
  searchKey: string
}
