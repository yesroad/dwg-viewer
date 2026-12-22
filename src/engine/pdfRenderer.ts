import { acexPdfExportDatabase } from '@mlightcad/cad-pdf-core'
import { AcPdfEntity, AcPdfRenderer } from '@mlightcad/pdf-renderer'

// PDF 부품이 커서 저장할 때만 불러오는 파일. 정적으로 import하면 첫 화면에 PDF 부품이 딸려 옴

// 그림 파일이 없는 자리와 OLE에 엔진이 까는 완전히 투명한 면. 화면에는 보이지 않는데 PDF 부품은 불투명하게 칠해 아래 도면을 가리는 문제
const { area } = AcPdfRenderer.prototype
AcPdfRenderer.prototype.area = function (this: AcPdfRenderer, shape) {
  return this.subEntityTraits.transparency.isClear ? new AcPdfEntity() : area.call(this, shape)
}

export const drawPdf = acexPdfExportDatabase
