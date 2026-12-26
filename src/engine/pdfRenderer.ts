import { acexPdfExportDatabase } from '@mlightcad/cad-pdf-core'
import { AcDbViewport } from '@mlightcad/data-model'
import { AcPdfEntity, AcPdfRenderer } from '@mlightcad/pdf-renderer'

// PDF 부품이 커서 저장할 때만 불러오는 파일. 정적으로 import하면 첫 화면에 PDF 부품이 딸려 옴

// 그림 파일이 없는 자리와 OLE에 엔진이 까는 완전히 투명한 면. 화면에는 보이지 않는데 PDF 부품은 불투명하게 칠해 아래 도면을 가리는 문제
const { area } = AcPdfRenderer.prototype
AcPdfRenderer.prototype.area = function (this: AcPdfRenderer, shape) {
  return this.subEntityTraits.transparency.isClear ? new AcPdfEntity() : area.call(this, shape)
}

// 출력하지 않는 레이어에 둔 뷰포트의 테두리. 화면에는 보이지 않는데 PDF 부품은 빠뜨린 것으로 보고 사각형을 직접 그려 넣는 문제
const { worldDraw } = AcDbViewport.prototype
AcDbViewport.prototype.worldDraw = function (this: AcDbViewport, renderer, delay) {
  const border = worldDraw.call(this, renderer, delay)
  return border ?? (renderer instanceof AcPdfRenderer ? new AcPdfEntity() : undefined)
}

export const drawPdf = acexPdfExportDatabase
