import { AcApDocManager, AcApSettingManager } from '@mlightcad/cad-simple-viewer'
import { AcDbBlockTableRecord, AcDbRasterImage, AcGePoint3d } from '@mlightcad/data-model'
import { IMAGE_LONG_SIDE } from '@/constants/limits'
import type { Box, CaptureRange, Region } from '@/types/engine'
import type { MarkOptions } from '@/types/export'
import { mapInOrder } from '@/utils/inOrder'
import { getActiveSpace } from './background'
import { captureMarks, getCaptureRegion } from './capture'
import { background } from './status'
import { waitUntilDrawn } from './view'

const MARK_LAYER = '마크업'

function toWorldBox({ x, y, width, height }: Region): Box {
  const { curView } = AcApDocManager.instance
  return {
    min: curView.screenToWorld({ x, y: y + height }),
    max: curView.screenToWorld({ x: x + width, y }),
  }
}

// 도면에 없는 레이어. 도면의 레이어에 얹으면 그 레이어를 끈 채 저장할 때 마크업까지 빠짐
function getFreeLayerName(): string {
  const { layerTable } = AcApDocManager.instance.curDocument.database.tables
  let name = MARK_LAYER
  for (let count = 2; layerTable.has(name); count += 1) name = `${MARK_LAYER} ${count}`
  return name
}

function getActiveBlock(): AcDbBlockTableRecord {
  const { curView, curDocument } = AcApDocManager.instance
  const block = curDocument.database.getObjectById(curView.activeLayoutBtrId)
  if (block instanceof AcDbBlockTableRecord) return block
  throw new Error('지금 배치를 찾지 못했어요.')
}

// 엔진은 PDF에 도면만 그려, 마크업과 측정을 그린 그림을 도면 객체로 잠깐 넣음. 흑백 PDF에서도 그림은 제 색이 남음
async function createMarkImage(region: Region, marks: MarkOptions): Promise<AcDbRasterImage> {
  const { min, max } = toWorldBox(region)
  const image = new AcDbRasterImage()
  image.image = await captureMarks(region, IMAGE_LONG_SIDE, marks)
  image.position = new AcGePoint3d(min.x, min.y, 0)
  image.width = max.x - min.x
  image.height = max.y - min.y
  return image
}

// 범위를 PDF로. 마크업과 측정은 화면의 자리마다 그림 하나씩
export async function renderPdf(
  displayBox: Box,
  title: string,
  markRegions: Region[],
  marks: MarkOptions | null,
): Promise<Uint8Array> {
  const { acexPdfExportDatabase } = await import('@mlightcad/cad-pdf-core')
  await waitUntilDrawn()
  const { context } = AcApDocManager.instance
  const block = getActiveBlock()
  const markImages = marks ? await mapInOrder(markRegions, (region) => createMarkImage(region, marks)) : []
  const layerName = getFreeLayerName()

  // 넣었다 빼는 그림이 화면에 그려지지 않게 도면의 변경을 화면에 알리지 않음
  context.suspend()
  try {
    for (const image of markImages) {
      block.appendEntity(image)
      // 넣기 전에 정하면 엔진이 그 레이어를 도면에 만들어 레이어 목록에 남음
      image.layer = layerName
    }
    return await acexPdfExportDatabase(context.doc.database, {
      modelSpaceFit: 'display',
      displayBox,
      exportLayouts: false,
      // 글자를 PDF 문자로 넣으면 대체 폰트에서 숫자 자간이 벌어지는 문제
      textMode: 'vector',
      colorMode: background.getSnapshot() === 'mono' ? 'monochrome' : 'color',
      title,
      fontMapping: AcApSettingManager.instance.fontMapping,
    })
  } finally {
    for (const image of markImages) image.erase()
    context.resume()
  }
}

export async function exportPdf(range: CaptureRange, title: string, marks: MarkOptions | null): Promise<Blob> {
  await waitUntilDrawn()
  // 배치는 엔진이 배치의 용지 설정대로만 그려, 범위와 상관없이 한 장 전체
  const region = getCaptureRegion(getActiveSpace() === 'model' ? range : 'drawing', marks !== null)
  const bytes = await renderPdf(toWorldBox(region), title, [region], marks)
  // 받은 배열의 타입이 공유 메모리까지 품고 있어 Blob이 받는 보통 배열로 복사
  return new Blob([bytes.slice()], { type: 'application/pdf' })
}
