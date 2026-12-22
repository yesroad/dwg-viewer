import { PAGE_MAX_SCALE, PAGE_MAX_ZOOM, PAGE_ROAM_ZOOM } from '@/constants/limits'
import type { Drag, Region } from '@/types/engine'
import type { PageView, Size, TextLine } from '@/types/pdf'
import { getTextView } from './textView'

export function fitPage(stage: Size, page: Size): PageView {
  const scale = Math.min(stage.width / page.width, stage.height / page.height)
  return { x: (stage.width - page.width * scale) / 2, y: (stage.height - page.height * scale) / 2, scale }
}

export function isZoomed(view: PageView, fitted: PageView): boolean {
  return view.scale > fitted.scale * 1.001
}

// 한 방향의 자리. 쪽이 화면 밖으로 사라지지 않게, 화면보다 넘친 만큼에 room을 더한 데까지만 옮김
function keepOffset(offset: number, stageLength: number, pageLength: number, room: number): number {
  const middle = (stageLength - pageLength) / 2
  const reach = Math.max(0, -middle) + room
  return Math.min(Math.max(offset, middle - reach), middle + reach)
}

// 전체 보기보다 작아지지 않고, 전체 보기에서는 늘 가운데. 확대할수록 여유를 늘려 가는 것은 축소하면서 가운데로 돌아올 때 튀지 않게 하기 위한 것
function keepView({ x, y, scale }: PageView, stage: Size, page: Size): PageView {
  const fitted = fitPage(stage, page).scale
  const kept = Math.min(Math.max(scale, fitted), Math.max(PAGE_MAX_SCALE, fitted * PAGE_MAX_ZOOM))
  const roam = Math.min(1, (kept / fitted - 1) / (PAGE_ROAM_ZOOM - 1)) / 2
  return {
    x: keepOffset(x, stage.width, page.width * kept, stage.width * roam),
    y: keepOffset(y, stage.height, page.height * kept, stage.height * roam),
    scale: kept,
  }
}

export function dragPage(view: PageView, { from, to, scale }: Drag, stage: Size, page: Size): PageView {
  // 더 커지거나 작아지지 못하는 배율에서는 from에 있던 곳이 to로 옮겨지기만 함
  const { scale: kept } = keepView({ ...view, scale: view.scale * scale }, stage, page)
  const ratio = kept / view.scale
  return keepView(
    { x: to.x - (from.x - view.x) * ratio, y: to.y - (from.y - view.y) * ratio, scale: kept },
    stage,
    page,
  )
}

// 화면의 크기가 바뀌면 전체 보기였던 것은 다시 맞추고, 확대해 보던 것은 가운데를 그대로 둠
export function resizePage(view: PageView, before: Size, after: Size, page: Size): PageView {
  if (!isZoomed(view, fitPage(before, page))) return fitPage(after, page)
  return keepView(
    { ...view, x: view.x + (after.width - before.width) / 2, y: view.y + (after.height - before.height) / 2 },
    after,
    page,
  )
}

// 찾은 글자를 가려지지 않은 자리의 가운데에 놓음. coveredWidth는 화면의 오른쪽에서 서랍이 가린 폭
export function showLine({ region, letterHeight }: TextLine, stage: Size, page: Size, coveredWidth: number): PageView {
  // 전체 보기에서는 쪽을 옮길 수 없어, 서랍이 가린 곳을 꺼내 보일 만큼은 확대
  const minScale = fitPage(stage, page).scale * (coveredWidth > 0 ? PAGE_ROAM_ZOOM : 1)
  const { x, y, width, height } = region
  const { min, max } = getTextView({
    textBox: { min: { x, y }, max: { x: x + width, y: y + height } },
    letterHeight,
    canvas: stage,
    coveredWidth,
    fittedPixelSize: 1 / minScale,
  })
  const scale = stage.width / (max.x - min.x)
  return keepView({ x: -min.x * scale, y: -min.y * scale, scale }, stage, page)
}

// 화면에 보이는 쪽의 부분을 기기의 px로 셈한 범위. 가장자리를 px에 맞춰야 그림이 흐려지지 않음
export function getVisiblePart(view: PageView, stage: Size, page: Size, pixelRatio: number): Region {
  const left = Math.max(0, Math.floor(view.x * pixelRatio))
  const top = Math.max(0, Math.floor(view.y * pixelRatio))
  const right = Math.ceil(Math.min(stage.width, view.x + page.width * view.scale) * pixelRatio)
  const bottom = Math.ceil(Math.min(stage.height, view.y + page.height * view.scale) * pixelRatio)
  return { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) }
}
