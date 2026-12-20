// 파일 머리글의 버전과 형식 이름, 이 형식으로 저장하는 AutoCAD의 연도
export const DWG_FORMATS = [
  { version: 'AC1032', name: '2018 형식', years: '2018 이후' },
  { version: 'AC1027', name: '2013 형식', years: '2013 ~ 2017' },
  { version: 'AC1024', name: '2010 형식', years: '2010 ~ 2012' },
  { version: 'AC1021', name: '2007 형식', years: '2007 ~ 2009' },
  { version: 'AC1018', name: '2004 형식', years: '2004 ~ 2006' },
  { version: 'AC1015', name: '2000 형식', years: '2000 ~ 2002' },
] as const
