// 화면에 못 그릴 수 있는 객체의 DXF 이름과 화면에 적는 이름
export const OBJECT_LABELS: Record<string, string | undefined> = {
  IMAGE: '이미지',
  OLEFRAME: 'OLE',
  OLE2FRAME: 'OLE',
  '3DSOLID': '3D 솔리드',
  REGION: '영역',
  SURFACE: '표면',
  ACAD_PROXY_ENTITY: '프록시 객체',
  PDFUNDERLAY: 'PDF 언더레이',
  DWFUNDERLAY: 'DWF 언더레이',
  DGNUNDERLAY: 'DGN 언더레이',
  ARC_DIMENSION: '호 길이 치수',
  LARGE_RADIAL_DIMENSION: '꺾기 치수',
}

export const OTHER_OBJECT_LABEL = '그 밖의 객체'
